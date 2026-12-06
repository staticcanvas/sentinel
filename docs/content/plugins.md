+++
title = "Plugins"
description = "Add dwell timing, counters, visibility meters, navigation highlighting, and focus effects to a Sentinel instance."
plugin_sections = true
api_reference = true
+++

Import installers from the optional ESM entry `@staticcanvas/sentinel/plugins`. Call `sentinel.plugin(installer)` to get a typed helper for that instance. Call the helper’s cleanup function before removing its targets or when you need to restore plugin-managed styles.

This is the stable plugin collection. The [extra plugins](../extra-plugins/) use separate imports and can evolve as their APIs are tested in more applications.

Counter, ScrollSync, Waypoints in its default mode, Spotlight, and StickyManager use the default watch on a target. To combine one of them with a regular watch, set `independent: true` on the regular watch. To combine two helpers that use the default watch, use separate Sentinel instances. Dwell and the other stable helpers register independently or use a dedicated observer. [Watch ownership](../api/#independent-watches)

Put the sample HTML in your page, CSS in its stylesheet, and JavaScript in its browser module. Use [Get started](../getting-started/) to set up the package and [Recipes](../recipes/) for core effects.

## Counter

{{< signature "observer.plugin(counterUp)(targets, duration?)" "() => void" >}}

This counter shows the final number without JavaScript. When it enters view, the plugin animates from zero to the finite number in `data-target`. With reduced motion or a nonpositive or nonfinite duration, the final value is set on entry.

~~~html
<p><span class="counter" data-target="120">120</span> projects shipped</p>
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { counterUp } from '@staticcanvas/sentinel/plugins';

const sentinel = new Sentinel({ threshold: 0.5 });
const count = sentinel.plugin(counterUp);
const stopCounting = count('.counter', 800);

// Call stopCounting() to cancel pending animation frames before unmounting.
~~~

Re-registering an element cancels its previous counter animation, including when you reuse a row for a different record. The returned cleanup cancels only its own animations. `sentinel.disconnect()` cancels all active counter animations on that instance. Reset the [live playground](../playground/) to run the one-shot demo again.

## Dwell

{{< signature "observer.plugin(dwell)(targets, { onDwell, duration? })" "WatchCleanup" >}}

Use `dwell` when briefly scrolling past an element should leave its state unchanged. This example marks an article summary as seen after half of it has stayed in view for 750 ms in a visible tab.

~~~html
<article id="summary">
  <h2>Build summary</h2>
  <p>The package and browser checks passed.</p>
  <p id="summary-status">Unseen</p>
</article>
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { dwell } from '@staticcanvas/sentinel/plugins/dwell';

const sentinel = new Sentinel({ threshold: 0.5 });
const track = sentinel.plugin(dwell);
const stop = track('#summary', {
  duration: 750,
  onDwell(element) {
    element.querySelector('#summary-status').textContent = 'Seen';
  },
});

// Call stop() when the article is removed.
~~~

The callback runs once per target. Leaving view, hiding the tab, or refreshing the observer resets the interval. Dwell can run alongside a regular watch. Starting Dwell again for the same element replaces its previous dwell interval. The callback receives the observer entry that made the target eligible. The instance’s root and margin define the observation area.

> [!NOTE]
> Dwell measures time at the visibility threshold in a foreground tab. Use a separate signal to decide whether someone read the content.

Try holding the dwell target in view in the [playground](../playground/). Scroll away early to see the timer reset.

## ScrollSync

{{< signature "observer.plugin(scrollSync)(targets, { target, update })" "() => void" >}}

`scrollSync` calls `update(ratio, element, target)` for each native sample. The callback controls how the output is rendered. The [visibility meter recipe](../recipes/#use-the-visible-ratio-to-update-a-meter) uses it to update a native `<progress>` element.

Use one target per meter to avoid multiple elements updating the same output. Set a threshold array for smaller steps between updates.

## Waypoints

{{< signature "observer.plugin(waypoints)(targets, { nav?, active?, selection?, ariaCurrent? }?)" "WatchCleanup" >}}

Use literal in-page links such as `href="#design"` with fragment names matching section IDs. The default `selection: 'last-entered'` highlights the last section that entered view. For document navigation, use `selection: 'first-visible'` with targets in document order so a later section in the same viewport does not take precedence. Set `ariaCurrent: true` to manage `aria-current="location"` on links to the registered sections. Other navigation links keep their classes and accessibility attributes.

~~~html
<nav aria-label="Article sections">
  <a href="#design">Design</a>
  <a href="#build">Build</a>
</nav>
<section id="design" class="chapter"><h2>Design</h2></section>
<section id="build" class="chapter"><h2>Build</h2></section>
~~~

~~~css
nav a.is-current { font-weight: bold; }
.chapter { min-block-size: 75vh; }
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { waypoints } from '@staticcanvas/sentinel/plugins';

const sentinel = new Sentinel({ threshold: 0.2 });
const stop = sentinel.plugin(waypoints)('.chapter', {
  nav: 'nav a',
  active: 'is-current',
  selection: 'first-visible',
  ariaCurrent: true,
});
~~~

First-visible mode uses an independent watch, updates after each observation batch, and clears the selection when no section qualifies or when you call `stop()`. Last-entered mode keeps the last selection until another section enters, including after cleanup.

> [!TIP]
> Use a threshold that your tallest section can reach. In a short scroll panel, observe a small marker near each heading if the section itself cannot reach the threshold.

## Spotlight

{{< signature "observer.plugin(spotlight)(selector, { dimOpacity? }?)" "WatchCleanup" >}}

`spotlight` dims out-of-view items while at least one matched item is inside the threshold. Removing a visible item updates the remaining group. When the last visible item leaves, affected elements recover their original inline opacity and priority. Use cleanup, its `unwatch(element)` method, or `sentinel.disconnect()` to release the plugin’s opacity changes.

~~~html
<section aria-label="Gallery">
  <figure class="gallery-frame"><img src="/images/coast.jpg" alt="Rocky coastline"></figure>
  <figure class="gallery-frame"><img src="/images/forest.jpg" alt="Forest canopy"></figure>
</section>
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { spotlight } from '@staticcanvas/sentinel/plugins';

const sentinel = new Sentinel({ threshold: 0.65 });
const stopSpotlight = sentinel.plugin(spotlight)('.gallery-frame', { dimOpacity: 0.55 });

// Call stopSpotlight() to restore the original inline opacity.
~~~

## StickyManager

{{< signature "observer.plugin(stickyManager)(selector, { trigger?, shrink?, scale?, shadow? }?)" "WatchCleanup" >}}

Set sticky positioning in CSS. The plugin styles the first element matched by the selector. It observes that element for shadow-only use by default. When you set `shrink: true`, pass a separate, unscaled `trigger` element or selector, such as a wrapper or marker. The trigger keeps its geometry while the banner scales. Cleanup and `sentinel.disconnect()` restore the inline declarations managed by the plugin.

~~~html
<div id="banner-marker" aria-hidden="true"></div>
<header class="section-banner">Build details</header>
~~~

~~~css
.section-banner {
  position: sticky;
  inset-block-start: 0;
  transform-origin: top center;
}
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { stickyManager } from '@staticcanvas/sentinel/plugins';

const sentinel = new Sentinel();
const stopStyling = sentinel.plugin(stickyManager)('.section-banner', { shadow: true });

// Call stopStyling() to restore the original inline shadow and transform.
~~~

To scale a banner, add an unscaled marker outside it and pass the marker’s selector.

~~~js
const stopShrinking = sentinel.plugin(stickyManager)('.section-banner', {
  trigger: '#banner-marker',
  shrink: true,
  scale: 0.9,
});
~~~

Place the marker at the original position when you need to detect when a header becomes pinned.

## Write an installer

An installer receives one Sentinel instance. Return a registration helper that passes the cleanup function through to the caller.

~~~js
import { Sentinel } from '@staticcanvas/sentinel';

function markVisited(instance) {
  return (targets) => instance.observeOnce(targets, { independent: true, addClass: 'was-visited' });
}

const sentinel = new Sentinel();
const stop = sentinel.plugin(markVisited)('article');
~~~

Use [`independent: true`](../api/#independent-watches) in custom installers when their watches need to coexist with other effects on the same target. Return the cleanup from `watch()` so the caller can release that installer’s registrations.

## VisibilityStore

{{< signature "observer.plugin(visibilityStore)(targets)" "{ getSnapshot, subscribe, stop }" >}}

The following examples use an `observer` created with `new Sentinel()`. Pass a scroll panel as `root` when the targets are inside one.

Read the currently visible elements from a cached, read-only array ordered by entry. `subscribe(listener)` coalesces notifications and returns an unsubscribe function. Call `getSnapshot()` to read the initial state, and call `stop()` to release the watches and listeners.

~~~js
import { visibilityStore } from '@staticcanvas/sentinel/plugins';

const store = observer.plugin(visibilityStore)('.card');
const unsubscribe = store.subscribe(() => {
  console.log(store.getSnapshot().length);
});
// On unmount, call unsubscribe() and store.stop().
~~~

## VisibleTime

{{< signature "observer.plugin(visibleTime)(targets)" "{ getMilliseconds, stop }" >}}

Measure cumulative time at the instance threshold while the document is visible. `getMilliseconds(element)` includes any interval in progress and returns `0` before any measured exposure. `stop()` ends measurement and keeps the total available for elements the caller still holds.

~~~js
import { visibleTime } from '@staticcanvas/sentinel/plugins';

const tracker = observer.plugin(visibleTime)('.article');
const article = document.querySelector('.article');
if (article) console.log(tracker.getMilliseconds(article));
// Call tracker.stop() to end measurement.
~~~

## ViewTask

{{< signature "observer.plugin(viewTask)(targets, { run, onError? })" "WatchCleanup" >}}

Start `run(element, signal, entry)` when a target enters. The signal aborts on exit, refresh, or cleanup. Supply `onError(error, element)` to handle failures from work that has not been aborted. Otherwise, Sentinel reports them to the browser.

> [!WARNING]
> Pass the signal to the operation and check it again before using the result. Code that ignores the signal can keep running after the target leaves.

~~~js
import { viewTask } from '@staticcanvas/sentinel/plugins';

const stop = observer.plugin(viewTask)('[data-preview]', {
  async run(element, signal) {
    const url = element.getAttribute('data-preview');
    if (!url) return;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Preview returned ' + response.status);
    const text = await response.text();
    if (!signal.aborted) element.textContent = text;
  },
});
~~~

## LazySources

{{< signature "observer.plugin(lazySources)(targets)" "WatchCleanup" >}}

Apply deferred source attributes to `<picture>` and `<img>` elements once. A picture is watched through its image. The helper copies source sizes and `srcset` before assigning the image fallback. Keep the image's alternative text in the HTML.

~~~html
<picture data-deferred>
  <source type="image/webp" data-srcset="/images/coast.webp">
  <img width="640" height="360" data-src="/images/coast.jpg" alt="Rocky coastline">
</picture>
~~~

~~~js
import { lazySources } from '@staticcanvas/sentinel/plugins';

const stop = observer.plugin(lazySources)('picture[data-deferred], img[data-deferred]');
// Write data-srcset, data-sizes, and data-src on the relevant elements.
~~~

## Hysteresis

{{< signature "observer.plugin(hysteresis)(targets, { enterRatio, exitRatio, enter?, leave? })" "WatchCleanup" >}}

Enter at or above the higher ratio and leave below the lower ratio or when intersection ends. The gap avoids repeated toggles near a single threshold. Each call uses its own observer for the ratio pair and inherits the instance's root and margins. Use the returned cleanup, its `unwatch(element)` method, or `disconnect()` to release it. Instance `unwatch()`, `refresh()`, and `setThreshold()` affect the main observer only.

~~~js
import { hysteresis } from '@staticcanvas/sentinel/plugins';

const stop = observer.plugin(hysteresis)('.preview', {
  enterRatio: 0.65,
  exitRatio: 0.35,
  enter: (element) => element.classList.add('engaged'),
  leave: (element) => element.classList.remove('engaged'),
});
~~~

## API reference

| Installer | Helper input | Defaults |
| --- | --- | --- |
| `counterUp` | Selector, element, or iterable and duration in milliseconds | `1200` ms |
| `dwell` | Targets and `{ onDwell, duration? }`. The callback receives `(element, entry)`. | `1000` ms. Duration is an integer from 1 to 2147483647 ms. |
| `scrollSync` | Targets and `{ target, update }`. The callback receives `(ratio, element, target)` | Uses the instance thresholds. Both options are required. |
| `waypoints` | Targets and optional `{ nav, active, selection, ariaCurrent }` | `nav: 'nav a'`, `active: 'active'`, `selection: 'last-entered'`, `ariaCurrent: false` |
| `spotlight` | Selector and optional `{ dimOpacity }` | `dimOpacity: 0.2` |
| `stickyManager` | Selector for one element and optional `{ trigger, shrink, scale, shadow }` | `shrink: false`, `scale: 1`, `shadow: true`. Shrinking requires a separate trigger. |
| `visibilityStore` | Targets. Returns `getSnapshot()`, `subscribe(listener)`, and `stop()`. | Uses the instance threshold. Empty until the first entry. |
| `visibleTime` | Targets. Returns `getMilliseconds(element)` and `stop()`. | Counts only foreground intervals. |
| `viewTask` | Targets and `{ run, onError? }`. | Uses the instance threshold; aborts on exit or cleanup. |
| `lazySources` | Picture or image targets. | One activation per image, with no automatic retry. |
| `hysteresis` | Targets and `{ enterRatio, exitRatio, enter?, leave? }`. | Both ratios are required. `0 <= exitRatio < enterRatio <= 1`. |
