+++
title = "Recipes"
description = "Build scroll reveals, preload assets, and observe mounted and recycled rows in scrolling panels."
+++

Each recipe uses a browser project with `@staticcanvas/sentinel` installed. Put the HTML in your page, the CSS in its stylesheet, and the JavaScript in its client-side module.

## Reveal a group once

Use `scene()` when a single section should trigger a sequence across its children. The markup remains readable before the observer starts. The effect runs only when motion is allowed.

~~~html
<section id="features">
  <h2>Product features</h2>
  <ul>
    <li class="feature">Run locally</li>
    <li class="feature">Export your work</li>
    <li class="feature">Share a link</li>
  </ul>
</section>
~~~

~~~css
@media (prefers-reduced-motion: no-preference) {
  .feature.is-revealed {
    animation: feature-enter 250ms ease-out both;
  }

  @keyframes feature-enter {
    from { opacity: 0.5; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
}
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';

const sentinel = new Sentinel({ threshold: 0.25 });
const stop = sentinel.scene('#features', {
  children: '.feature',
  addClass: 'is-revealed',
  stagger: 80,
});

// Call stop() if this section is removed.
~~~

`stagger` is the time between children in DOM order. Cleanup cancels work that has yet to run. Classes already applied stay on the elements.

## Preload a background before it reaches the screen

A positive `rootMargin` extends the observation area. Use that extra space to start loading an asset as the user approaches it.

~~~html
<div class="photo-panel" data-bg="/images/mountain.jpg" aria-hidden="true"></div>
~~~

~~~css
.photo-panel {
  min-height: 16rem;
  background: #263437 center / cover no-repeat;
}
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';

const preload = new Sentinel({ threshold: 0, rootMargin: '200px 0px' });
preload.lazyLoad('[data-bg]');
~~~

The browser requests the background after Sentinel sets `background-image`. Use an `<img>` with descriptive alternative text when the image conveys content.

## Observe a panel instead of the page viewport

Give the panel a fixed block size and pass the panel element as `root`. A threshold of `0.5` then means half of the target is visible inside that panel.

~~~html
<div class="log-panel" tabindex="0" aria-label="Build log">
  <p>Fetching dependencies…</p>
  <p>Building assets…</p>
  <p>Indexing the site…</p>
  <p class="log-summary">Build complete.</p>
</div>
~~~

~~~css
.log-panel {
  block-size: 5rem;
  overflow: auto;
}

.log-summary.is-visible { font-weight: bold; }
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';

const root = document.querySelector('.log-panel');
const sentinel = new Sentinel({ root, threshold: 0.5 });
sentinel.watch(root.querySelectorAll('.log-summary'), { inView: 'is-visible' });
~~~

Try changing the root threshold in the [live playground](../playground/) to see how it affects partially visible targets.

## Observe a dynamic note list

Create one observer with the scroll panel as its root. The app calls `bindRow()` after mounting a row and whenever a renderer reuses that element for another note. A half-second in view marks a note as seen. The app keys that state by note ID.

~~~html
<ul id="notes-panel" tabindex="0" aria-label="Notes"></ul>
~~~

~~~css
#notes-panel { block-size: 12rem; overflow: auto; }
#notes-panel li { min-block-size: 4rem; }
#notes-panel .in-view { font-weight: bold; }
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { dwell } from '@staticcanvas/sentinel/plugins/dwell';

export function createNoteList(root, seen = new Set()) {
  const visibility = new Sentinel({ root, threshold: 0.5 });
  const trackDwell = visibility.plugin(dwell);
  const cleanups = new Map();

  function unbindRow(row) {
    cleanups.get(row)?.();
    cleanups.delete(row);
    row.classList.remove('in-view');
  }

  function bindRow(row, note) {
    unbindRow(row);
    const render = () => {
      row.textContent = seen.has(note.id) ? `${note.title} (seen)` : note.title;
    };
    render();

    const stopWatch = visibility.watch(row, { inView: 'in-view' });
    const stopDwell = seen.has(note.id) ? undefined : trackDwell(row, {
      duration: 500,
      onDwell() {
        seen.add(note.id);
        render();
      },
    });
    cleanups.set(row, () => {
      stopWatch();
      stopDwell?.();
    });
  }

  function dispose() {
    for (const row of cleanups.keys()) unbindRow(row);
    visibility.disconnect();
  }

  return { bindRow, unbindRow, dispose };
}
~~~

Save the example as `note-list.js` and call it when the panel mounts.

~~~js
import { createNoteList } from './note-list.js';

const panel = document.querySelector('#notes-panel');
const notes = createNoteList(panel);
const row = document.createElement('li');
panel.append(row);
notes.bindRow(row, { id: 'meeting', title: 'Meeting notes' });

// When the renderer recycles this element:
notes.bindRow(row, { id: 'ideas', title: 'Ideas' });

// When the renderer removes the row:
notes.unbindRow(row);
row.remove();

// When the panel closes:
notes.dispose();
~~~

Keep the `seen` set in app state if it needs to survive a panel remount. Use a small marker near the heading as the observed target if a note is too tall to meet the threshold. Dwell records geometry and time in a visible tab. The app defines what counts as read.

## Use the visible ratio to update a meter

Register several thresholds when you need more than enter and leave callbacks. This meter shows the portion of a preview visible in the viewport. It updates at intersection threshold crossings.

~~~html
<label for="preview-visibility">Preview visible</label>
<progress id="preview-visibility" max="1" value="0"></progress>
<section id="preview">Preview content</section>
~~~

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { scrollSync } from '@staticcanvas/sentinel/plugins';

const thresholds = Array.from({ length: 21 }, (_, index) => index / 20);
const sentinel = new Sentinel({ threshold: thresholds });
const sync = sentinel.plugin(scrollSync);

sync('#preview', {
  target: '#preview-visibility',
  update(ratio, _preview, meter) {
    meter.value = ratio;
  },
});
~~~

The ratio measures visible target area. For a tall target, the viewport may never be large enough for the ratio to reach `1`.

## API reference

| API | Input | Default |
| --- | --- | --- |
| [`scene()`](../api/#methods) | Targets plus `children`, `addClass`, and optional `stagger` in milliseconds | `stagger: 100` |
| [`lazyLoad()`](../api/#methods) | Targets with `data-src`, `data-srcset`, or `data-bg` | Loads at first entry |
| [`root` and `rootMargin`](../api/#constructor) | Root element or document, plus native CSS margin syntax | `null` and `0px` |
| [`scrollSync`](../plugins/#scrollsync) | Targets, output element, and ratio callback | Uses the instance’s thresholds |
