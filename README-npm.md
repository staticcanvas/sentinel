# Sentinal

Sentinal is a framework-agnostic browser library built on `IntersectionObserver`. Watch elements in the viewport or a scroll container, respond as they enter or leave, and clean up each registration when its element is removed or reused.

## Installation

```sh
bun add @staticcanvas/sentinal
npm install @staticcanvas/sentinal
```

Use `deno add jsr:@staticcanvas/sentinal` to install from JSR.

## Quick start

```js
import { Sentinal } from '@staticcanvas/sentinal';

const sentinal = new Sentinal({ threshold: 0.25 });
const stop = sentinal.watch('.card', { inView: 'visible' });
```

Call `stop()` when the watched cards are removed or reused, or `stop.unwatch(card)` to release one card. Call `sentinal.disconnect()` when the instance is no longer needed. In a dynamic app, construct the instance in the browser after mounting and pass each mounted element to `watch()` so its cleanup can follow the component lifecycle.

## Plugins

Import optional ESM plugins from `@staticcanvas/sentinal/plugins`. Use `lazySources` for responsive images, `visibleTime` for foreground exposure, or `viewTask` to abort work on exit. The core package includes ESM, npm CommonJS, and browser UMD builds. Plugins use ESM.

`@staticcanvas/sentinal/plugins/dwell` imports only the dwell installer. Use it to mark a target as seen after it stays in view for a continuous interval in a visible tab.

Use `@staticcanvas/sentinal/plugins/extra` for experimental helpers such as `liveTargets` for changing DOM targets, `viewBudget` for limiting active work, and `activeItem` for selecting the most visible item from the latest samples.

LoadMore and PauseMedia also have dedicated imports at `@staticcanvas/sentinal/plugins/extra/load-more` and `@staticcanvas/sentinal/plugins/extra/pause-media`. [Plugin reference](https://staticcanvas.github.io/sentinal/plugins/) · [Experimental plugins](https://staticcanvas.github.io/sentinal/extra-plugins/)

## API reference

| Call | Purpose |
| --- | --- |
| `new Sentinal({ root, threshold, rootMargin, scrollMargin, debug })` | Creates a browser observer. The default threshold is 0.25. Browsers that support `scrollMargin` apply it to nested scroll containers. |
| `watch(targets, options?)` | Registers a selector, element, or iterable and returns a cleanup function. |
| `once(targets, callback)` | Calls a callback at first entry and returns a cleanup function. |
| `lazyLoad(targets)` | Applies `data-src`, `data-srcset`, or `data-bg` at first entry. |
| `refresh()`, `setThreshold(value)` | Recreate observation for the current targets. Register newly mounted elements with `watch()`. |
| `disconnect()` | Cancels watches, pending effects, and the debug guide. |

See the complete method and option reference or try threshold changes in the playground. [API reference](https://staticcanvas.github.io/sentinal/api/) · [Playground](https://staticcanvas.github.io/sentinal/playground/)
