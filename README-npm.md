# Sentinal

Sentinal uses IntersectionObserver to trigger visibility effects, one-shot callbacks, and lazy loading with one observer per instance.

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

sentinal.once('#intro', (element) => element.classList.add('seen'));
sentinal.lazyLoad('img[data-src]');

// Call stop() to cancel this watch, or disconnect() to dispose of the observer.
```

The package includes ESM, CommonJS, browser UMD bundles, source maps, and generated TypeScript declarations. Import optional ESM plugins from `@staticcanvas/sentinal/plugins`, including `visibilityStore`, `visibleTime`, `viewTask`, `lazySources`, and `hysteresis`.

`@staticcanvas/sentinal/plugins/dwell` imports only the dwell installer. Use it to mark a target as seen after it stays in view for a continuous interval in a visible tab.

Use `@staticcanvas/sentinal/plugins/extra` for experimental helpers, including `liveTargets`, `pauseAnimations`, `viewBudget`, `exposureBatch`, and `activeItem`. These APIs may change before promotion.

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
