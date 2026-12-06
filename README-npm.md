# Sentinel

Sentinel is a framework-agnostic browser library built on `IntersectionObserver`. Watch elements in the viewport or a scroll container, respond as they enter or leave, and clean up each registration when its element is removed or reused.

## Installation

```sh
bun add @staticcanvas/sentinel
npm install @staticcanvas/sentinel
```

Use `deno add jsr:@staticcanvas/sentinel` to install from JSR.

## Quick start

```js
import { Sentinel } from '@staticcanvas/sentinel';

const sentinel = new Sentinel({ threshold: 0.25 });
const stop = sentinel.watch('.card', { inView: 'visible' });
```

Call `stop()` when the watched cards are removed or reused, or `stop.unwatch(card)` to release one card. Call `sentinel.disconnect()` when the instance is no longer needed. In a dynamic app, construct the instance in the browser after mounting and pass each mounted element to `watch()` so its cleanup can follow the component lifecycle.

## Plugins

Import optional ESM plugins from `@staticcanvas/sentinel/plugins`. Use `lazySources` for responsive images, `visibleTime` for foreground exposure, or `viewTask` to abort work on exit. The core package includes ESM, npm CommonJS, and browser UMD builds. Plugins use ESM.

`@staticcanvas/sentinel/plugins/dwell` imports only the dwell installer. Use it to mark a target as seen after it stays in view for a continuous interval in a visible tab.

Use `@staticcanvas/sentinel/plugins/extra` for experimental helpers such as `liveTargets` for changing DOM targets, `viewBudget` for limiting active work, and `activeItem` for selecting the most visible item from the latest samples.

LoadMore and PauseMedia also have dedicated imports at `@staticcanvas/sentinel/plugins/extra/load-more` and `@staticcanvas/sentinel/plugins/extra/pause-media`. [Plugin reference](https://staticcanvas.github.io/sentinel/plugins/) · [Experimental plugins](https://staticcanvas.github.io/sentinel/extra-plugins/)

## Diagnostics

Install `@staticcanvas/logcad` if you want styled console output. Import `createSentinelLoggerLogcad` from `@staticcanvas/sentinel/adapters/logcad` and pass `createSentinelLoggerLogcad(Logcad)` as the `logger` option. [Logcad setup](https://staticcanvas.github.io/sentinel/api/#styled-diagnostics-with-logcad)

## API reference

| Call | Purpose |
| --- | --- |
| `new Sentinel({ root, threshold, rootMargin, scrollMargin, debug })` | Creates a browser observer. The default threshold is 0.25. Browsers that support `scrollMargin` apply it to nested scroll containers. |
| `watch(targets, options?)` | Registers a selector, element, or iterable and returns a cleanup function. |
| `once(targets, callback)` | Calls a callback at first entry and returns a cleanup function. |
| `lazyLoad(targets)` | Applies `data-src`, `data-srcset`, or `data-bg` at first entry. |
| `refresh()`, `setThreshold(value)` | Recreate observation for the current targets. Register newly mounted elements with `watch()`. |
| `disconnect()` | Cancels watches, pending effects, and the debug guide. |

See the complete method and option reference or try threshold changes in the playground. [API reference](https://staticcanvas.github.io/sentinel/api/) · [Playground](https://staticcanvas.github.io/sentinel/playground/)
