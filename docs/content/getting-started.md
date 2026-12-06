+++
title = "Get started"
description = "Install Sentinal and observe your first element."
+++

Sentinal builds on the browser's `IntersectionObserver`. Use `watch()` to register enter and leave callbacks or toggle classes, and keep the returned cleanup function with the element. This works for static markup and elements mounted by an app.

## Install

After the first release, install the npm package or add it from JSR.

```sh
bun add @staticcanvas/sentinal
deno add jsr:@staticcanvas/sentinal
```

To build directly from the repository, run `bun install --frozen-lockfile` and `bun run build`. The staged package is in `dist/sentinal/`.

## Run a page without a bundler

Save the [browser ESM bundle](../assets/library/sentinal.esm.js) as `sentinal.esm.js` next to this `index.html`. Open the page through a local HTTP server and scroll to the example card.

~~~html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Sentinal example</title>
<style>
  body { font: 1rem system-ui; }
  main { padding-block: 50vh; }
  .feature { padding: 2rem; border: 2px solid #888; }
  .feature.in-view { border-color: #13734b; background: #d8f5e6; }
</style>
<main>
  <h1>Scroll to the card</h1>
  <article class="feature">The card changes when it reaches the threshold.</article>
</main>
<script type="module">
  import { Sentinal } from './sentinal.esm.js';

  const sentinal = new Sentinal({ threshold: 0.5 });
  sentinal.watch('.feature', { inView: 'in-view' });
</script>
</html>
~~~

## Watch a target and clean up

```js
import { Sentinal } from '@staticcanvas/sentinal';

const sentinal = new Sentinal({ threshold: 0.25 });
const stop = sentinal.watch('.feature', { inView: 'in-view' });

// Call stop() when this feature is removed.
```

Load a module after the target markup is available. Keep the content readable before observation starts and respect reduced motion in your styles.

## Observe a scroll container

```js
const viewport = document.querySelector('.viewport');
const inside = new Sentinal({ root: viewport, threshold: 0.5 });
inside.once('.sample', (element) => {
  element.classList.add('visited');
});
```

Pass an element reference or select only elements in that root. Call `disconnect()` when disposing of the instance.

## Lazy loading

Set `data-src` on an image or compatible media element, `data-srcset` for responsive sources, or `data-bg` for a CSS background. The target receives the source on entry and then stops observing.

```js
sentinal.lazyLoad('img[data-src], [data-bg]');
```

## Manage application lifecycle

Create the observer in the browser after the host element mounts or hydrates. Give each mounted element its own watch and call its cleanup when your renderer removes or reuses that element. Cleanup leaves previously applied classes on the element, so clear any transient classes before binding a recycled row.

```js
import { Sentinal } from '@staticcanvas/sentinal';

export function mountVisibility(panel) {
  const sentinal = new Sentinal({ root: panel });
  return {
    watchRow: (row) => sentinal.watch(row, { inView: 'visible' }),
    dispose: () => sentinal.disconnect(),
  };
}
```

Call `watchRow(row)` after the row mounts and use its return value as the row cleanup. Call `dispose()` when the panel unmounts. Selectors resolve when you call `watch()`. Use `refresh()` to recreate observation for the current targets. [Dynamic note-list recipe](../recipes/#observe-a-dynamic-note-list)

## API reference

| Use case | Method | Next example |
| --- | --- | --- |
| Toggle a class | [`watch()`](../api/#methods) | [Reveal a group once](../recipes/#reveal-a-group-once) |
| Observe a nested scroller | [`Sentinal({ root })`](../api/#constructor) | [Observe a panel](../recipes/#observe-a-panel-instead-of-the-page-viewport) |
| Load an asset on entry | [`lazyLoad()`](../api/#methods) | [Preload a background](../recipes/#preload-a-background-before-it-reaches-the-screen) |
| Add a counter or another effect | [`plugin()`](../api/#methods) | [Plugin examples](../plugins/) |
