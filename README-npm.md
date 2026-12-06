# Sentinal

Sentinal is a framework-agnostic browser library built on `IntersectionObserver`. Watch elements in the viewport or a scroll container, respond as they enter or leave, and clean up each registration when its element is removed or reused.

## Installation

```sh
bun add @staticcanvas/sentinal
```

Use `deno add jsr:@staticcanvas/sentinal` to install from JSR.

## Quick start

```js
import { Sentinal } from '@staticcanvas/sentinal';

const sentinal = new Sentinal({ threshold: 0.25 });
const stop = sentinal.watch('.card', { inView: 'visible' });
```

Call `stop()` when the watched cards are removed or reused. Call `sentinal.disconnect()` when the instance is no longer needed. In a dynamic app, pass the mounted element to `watch()` so its cleanup can follow the component lifecycle.

## Plugins

Import optional ESM plugins from `@staticcanvas/sentinal/plugins`. Use `lazySources` for responsive images, `visibleTime` for foreground exposure, or `viewTask` to abort work on exit. The package includes ESM, CommonJS, browser UMD bundles, source maps, and TypeScript declarations.

`@staticcanvas/sentinal/plugins/dwell` imports only the dwell installer. Use it to mark a target as seen after it stays in view for a continuous interval in a visible tab.

Use `@staticcanvas/sentinal/plugins/extra` for experimental helpers such as `liveTargets` for changing DOM targets, `viewBudget` for limiting active work, and `activeItem` for selecting the most visible item from the latest samples.

Use the [documentation and live playground](https://staticcanvas.github.io/sentinal/) to test threshold changes and inspect events.

## API reference

| Call | Purpose |
| --- | --- |
| `new Sentinal({ root, threshold, rootMargin, scrollMargin, debug })` | Creates a browser observer. The default threshold is 0.25. Browsers that support `scrollMargin` apply it to nested scroll containers. |
| `watch(targets, options)` | Registers a selector, element, or iterable and returns a cleanup function. |
| `once(targets, callback)` | Calls a callback at first entry and returns a cleanup function. |
| `lazyLoad(targets)` | Applies `data-src`, `data-srcset`, or `data-bg` at first entry. |
| `setThreshold(value)` | Updates the native threshold and refreshes current targets. |
| `disconnect()` | Cancels watches, pending effects, and the debug guide. |
