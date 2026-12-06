+++
title = "Extra plugins"
description = "Opt into experimental helpers for loading feed pages and pausing offscreen video."
plugin_sections = true
api_reference = true
+++

Import the experimental installers from `@staticcanvas/sentinel/plugins/extra`. LoadMore and PauseMedia also have [dedicated entry points](../getting-started/#install). They use the same installer pattern as [stable plugins](../plugins/). Their APIs may change while they are tested in different applications. LoadMore and PauseMedia use the default watch on their targets. Use `independent: true` for regular watches you want to keep on those targets. The other extras use independent watches.

## Load another page

{{< signature "observer.plugin(loadMore)(marker, { loadPage, onError })" "{ load, stop }" >}}

Keep one marker after the result list. The marker requests one page per entry.

> [!TIP]
> Keep a visible **Load more** button available. It can fetch another page when the marker stays in view or retry after a failure.

The JavaScript below expects `/api/feed?page=2` to return JSON with an `items` array of strings and a `hasMore` boolean. The page already contains the first result.

~~~html
<ul id="results">
  <li>First result</li>
</ul>
<button id="load-more" type="button">Load more</button>
<p id="feed-status" role="status"></p>
<div id="feed-marker" aria-hidden="true" style="min-height: 1px"></div>
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { loadMore } from '@staticcanvas/sentinel/plugins/extra/load-more';

const results = document.querySelector('#results');
const button = document.querySelector('#load-more');
const status = document.querySelector('#feed-status');
let page = 2;

const observer = new Sentinel({ threshold: 0, rootMargin: '160px 0px' });
const pager = observer.plugin(loadMore)(document.querySelector('#feed-marker'), {
  async loadPage(signal) {
    status.textContent = 'Loading more results…';
    const response = await fetch('/api/feed?page=' + page, { signal });
    if (!response.ok) throw new Error('Feed returned ' + response.status);
    const { items, hasMore } = await response.json();
    if (signal.aborted) return false;

    for (const title of items) {
      const row = document.createElement('li');
      row.textContent = title;
      results.append(row);
    }
    page += 1;
    status.textContent = hasMore ? 'More results loaded.' : 'All results loaded.';
    button.disabled = !hasMore;
    return hasMore;
  },
  onError() {
    status.textContent = 'Could not load results. Use Load more to retry.';
  },
});

button.addEventListener('click', pager.load);
// On unmount, remove the click listener and call pager.stop().
~~~

Automatic and manual triggers share the request in flight. A failure leaves the marker active for a later entry or manual retry. Returning `false` ends observation after the final page. Leaving the observation area keeps the request running. Teardown aborts the signal, so the loader must forward it to `fetch` and check it again before inserting results.

## Pause inline video

{{< signature "observer.plugin(pauseMedia)(targets, { pauseWhenHidden? }?)" "() => void" >}}

Use this in a scrolling video feed where scrolling away should leave playback paused. The helper pauses video on exit and, by default, when the tab becomes hidden. Native controls still own playback when the viewer returns.

~~~html
<video data-inline controls playsinline preload="metadata" src="/media/preview.mp4">
  <track kind="captions" src="/media/preview.en.vtt" srclang="en" label="English">
</video>
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { pauseMedia } from '@staticcanvas/sentinel/plugins/extra/pause-media';

const observer = new Sentinel({ threshold: 0.1 });
const stop = observer.plugin(pauseMedia)('video[data-inline]');
// Call stop() when removing the feed.
~~~

The helper rechecks visibility when playback starts or returns inline. Standard Picture-in-Picture and fullscreen, plus reported WebKit video presentation modes, are exempt while active. Browser-owned playback modes that the page cannot detect need application-specific testing.

## LiveTargets

{{< signature "observer.plugin(liveTargets)(root, selector, { getKey?, attributeFilter?, ...watchOptions }?)" "() => void" >}}

The following examples use an `observer` created with `new Sentinel()`.

Watch a selector within a component subtree and reconcile when nodes or attributes change. The helper matches descendants of the supplied root, including elements that become eligible after attribute changes. Pass the subtree to `liveTargets()` to scope the selector. Pass a scroll root to the Sentinel constructor to scope intersection geometry. The returned function stops both DOM and visibility observation.

If a list renderer reuses a DOM row for a new record, pass `getKey(element)` to read a stable string or number from the row. When a DOM mutation changes that key, LiveTargets removes the old watch and starts a fresh registration. This allows `once: true` to run once for each record bound to the row. With no key function, the element itself defines the registration. Run cleanup when the whole list unmounts.

Use `attributeFilter` in frequently updated subtrees to limit rescans to attribute names used by the selector or record key. Include relevant attributes on ancestor elements when the selector depends on them. Child-list mutations always trigger reconciliation. Omit the filter to observe all attribute changes.

> [!WARNING]
> Keep the selector independent of the classes your watch toggles. A watch that changes whether its own target matches can repeatedly register and remove that target.

~~~js
import { liveTargets } from '@staticcanvas/sentinel/plugins/extra';

const results = document.querySelector('#results');
const stop = results && observer.plugin(liveTargets)(results, '[data-result]', {
  attributeFilter: ['data-result'],
  getKey: (row) => row.getAttribute('data-result'),
  once: true,
  enter(row) {
    window.dispatchEvent(new CustomEvent('result-in-view', { detail: row.getAttribute('data-result') }));
  },
});
~~~

## PauseAnimations

{{< signature "observer.plugin(pauseAnimations)(targets, { getAnimations? }?)" "WatchCleanup" >}}

Pause running Web Animations on the first out-of-view sample or on exit. Resume only animations the helper paused. Register the element that owns the animations, or provide `getAnimations(element)` to select the animations. The default calls `element.getAnimations()` when available.

~~~js
import { pauseAnimations } from '@staticcanvas/sentinel/plugins/extra';

const stop = observer.plugin(pauseAnimations)('.animated-card');
// Call stop() to release the watches and resume their paused animations.
~~~

## ViewBudget

{{< signature "observer.plugin(viewBudget)(targets, { run, limit?, onError? })" "WatchCleanup" >}}

Limit active work slots for visible targets. Candidates wait in entry order. When a slot opens, the next eligible candidate starts. `run(element, signal, entry)` starts the work. A slot lasts until the target leaves or the registration ends, unless the work fails. Resolving a promise successfully keeps the slot active. Use `onError(error, element)` to handle a failure. The work must honor its abort signal to stop when a slot is released.

~~~js
import { viewBudget } from '@staticcanvas/sentinel/plugins/extra';

const stop = observer.plugin(viewBudget)('.preview', {
  limit: 2,
  run(element, signal) {
    element.classList.add('active-preview');
    signal.addEventListener('abort', () => element.classList.remove('active-preview'), { once: true });
  },
});
~~~

## ExposureBatch

{{< signature "observer.plugin(exposureBatch)(targets, { onBatch, maxSize?, delay? })" "{ flush, stop }" >}}

Batch the first threshold entry for each target. `onBatch(entries)` receives native entries in delivery order. A batch flushes when its size or wait limit is reached. Call `flush()` before `stop()` if you want to deliver the last partial batch. Cleanup discards records still buffered.

~~~js
import { exposureBatch } from '@staticcanvas/sentinel/plugins/extra';

const impressions = observer.plugin(exposureBatch)('.item', {
  maxSize: 20,
  delay: 500,
  onBatch(entries) {
    console.log(entries.map(({ target }) => target.id));
  },
});
~~~

## ActiveItem

{{< signature "observer.plugin(activeItem)(targets, onChange)" "{ getActive, stop }" >}}

Select the element with the highest reported intersection ratio. Ties keep the current item when it is still eligible. Supply several native thresholds for finer samples. Selection updates after each batch. `getActive()` returns an element or `null`. When the selection changes, `onChange(current, previous)` receives the new and prior elements, either of which can be `null`. Stopping or disconnecting an active selection calls `onChange(null, previous)` once so the application can remove its selection state.

~~~js
import { activeItem } from '@staticcanvas/sentinel/plugins/extra';

const selection = observer.plugin(activeItem)('.slide', (current, previous) => {
  previous?.removeAttribute('aria-current');
  current?.setAttribute('aria-current', 'true');
});
// Call selection.stop() when the carousel no longer needs observation.
~~~

## API reference

| Installer | Helper input | Return |
| --- | --- | --- |
| `loadMore` | One marker element and `{ loadPage, onError }`. `loadPage(signal)` returns a boolean or a promise of one. | `{ load, stop }`. `load()` shares active work. `stop()` removes the watch and aborts pending work. |
| `pauseMedia` | Video selector, element, or iterable and optional `{ pauseWhenHidden }`. The option defaults to `true`. | Cleanup for the watches and their presentation listeners. |
| `liveTargets` | One subtree, a selector, and optional watch options plus `getKey(element)` and `attributeFilter`. | Cleanup for the DOM and visibility observers. |
| `pauseAnimations` | Targets and optional `{ getAnimations }`. | Cleanup for the watches and for animations paused by the helper. |
| `viewBudget` | Targets and `{ run, limit?, onError? }`. The default limit is two. | Cleanup and abort for active slots. |
| `exposureBatch` | Targets and `{ onBatch, maxSize?, delay? }`. The defaults are 20 entries and 500 ms. | `{ flush, stop }` for pending batches. |
| `activeItem` | Targets and a callback that receives the current and previous items. | `{ getActive, stop }`. The selection is empty until a sample qualifies. |
