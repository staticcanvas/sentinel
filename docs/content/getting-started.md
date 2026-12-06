+++
title = "Get started"
description = "Install Sentinel and observe your first element."
+++

Sentinel builds on the browser's `IntersectionObserver`. Use `watch()` to register enter and leave callbacks or toggle classes, and keep the returned cleanup function with the element. This works for static markup and elements mounted by an app.

## Install

For a published release, use one of these commands in your project directory.

```sh
bun add @staticcanvas/sentinel
npm install @staticcanvas/sentinel
deno add jsr:@staticcanvas/sentinel
```

To build directly from the repository, run `bun install --frozen-lockfile` and `bun run build`. The staged package is in `dist/sentinel/`.

| Entry point | Exports |
| --- | --- |
| `@staticcanvas/sentinel` | Core constructor. ESM and npm CommonJS builds include TypeScript declarations. |
| `@staticcanvas/sentinel/adapters/logcad` | Optional ESM adapter for [styled diagnostics](../api/#styled-diagnostics-with-logcad). |
| `@staticcanvas/sentinel/plugins` | Named ESM exports for the [stable plugins](../plugins/). |
| `@staticcanvas/sentinel/plugins/dwell` | The Dwell installer by itself. |
| `@staticcanvas/sentinel/plugins/extra` | Named ESM exports for the [experimental plugins](../extra-plugins/). |
| `@staticcanvas/sentinel/plugins/extra/load-more` | The LoadMore installer by itself. |
| `@staticcanvas/sentinel/plugins/extra/pause-media` | The PauseMedia installer by itself. |

## Run a page without a bundler

Save the [browser ESM bundle](../assets/library/sentinel.esm.js) as `sentinel.esm.js` next to this `index.html`. Open the page through a local HTTP server and scroll to the example card.

~~~html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Sentinel example</title>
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
  import { Sentinel } from './sentinel.esm.js';

  const sentinel = new Sentinel({ threshold: 0.5 });
  sentinel.watch('.feature', { inView: 'in-view' });
</script>
</html>
~~~

For a classic script, load the [browser UMD bundle](../assets/library/sentinel.js) before your script and call `new window.sentinel.Sentinel()`. Both browser bundles include the core. Plugin examples use the ESM entry points listed above.

## Watch a target and clean up

```js
import { Sentinel } from '@staticcanvas/sentinel';

const sentinel = new Sentinel({ threshold: 0.25 });
const stop = sentinel.watch('.feature', { inView: 'in-view' });

// Call stop() when this feature is removed.
```

Load a module after the target markup is available. Keep the content readable before observation starts and respect reduced motion in your styles.

## Observe a scroll container

```js
const viewport = document.querySelector('.viewport');
const inside = new Sentinel({ root: viewport, threshold: 0.5 });
inside.once('.sample', (element) => {
  element.classList.add('visited');
});
```

Pass an element reference or select only elements in that root. Call `disconnect()` when disposing of the instance.

## Lazy loading

Set `data-src` on an image or compatible media element, `data-srcset` for a responsive image, or `data-bg` for a CSS background. The target receives the attributes on its first entry. Use [LazySources](../plugins/#lazysources) to apply sizes and sources inside a `<picture>` element.

```js
sentinel.lazyLoad('img[data-src], [data-bg]');
```

## Manage application lifecycle

Create the observer in the browser after the host element mounts or hydrates. Give each mounted element its own watch and call its cleanup when your renderer removes or reuses that element. Cleanup leaves previously applied classes on the element, so clear any transient classes before binding a recycled row.

```js
import { Sentinel } from '@staticcanvas/sentinel';

export function mountVisibility(panel) {
  const sentinel = new Sentinel({ root: panel });
  return {
    watchRow: (row) => sentinel.watch(row, { inView: 'visible' }),
    dispose: () => sentinel.disconnect(),
  };
}
```

Call `watchRow(row)` after the row mounts and use its return value as the row cleanup. Call `dispose()` when the panel unmounts. Selectors resolve when you call `watch()`. Use `refresh()` to recreate observation for the current targets. [Dynamic note-list recipe](../recipes/#observe-a-dynamic-note-list)

## API reference

| Use case | Method | Next example |
| --- | --- | --- |
| Toggle a class | [`watch()`](../api/#methods) | [Reveal a group once](../recipes/#reveal-a-group-once) |
| Observe a nested scroller | [`Sentinel({ root })`](../api/#constructor) | [Observe a panel](../recipes/#observe-a-panel-instead-of-the-page-viewport) |
| Load an asset on entry | [`lazyLoad()`](../api/#methods) | [Preload a background](../recipes/#preload-a-background-before-it-reaches-the-screen) |
| Add a counter or another effect | [`plugin()`](../api/#methods) | [Plugin examples](../plugins/) |
