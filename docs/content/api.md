+++
title = "API reference"
linkTitle = "API"
description = "Sentinel constructor options, observation lifecycle, and visibility callbacks."
api_reference = true
+++

## Constructor

{{< signature "new Sentinel(options?)" "Sentinel" >}}

The package root exports the same constructor as `Sentinel` and as the default export. The npm package supports ESM and CommonJS. The browser UMD bundle exposes `sentinel.Sentinel`. Construct an instance in the browser, where `IntersectionObserver` is available. [Installation and entry points](../getting-started/#install)

| Option | Type | Default | Behavior |
| --- | --- | --- | --- |
| `threshold` | `number\|number[]` | `0.25` | Ratios from 0 to 1. The lowest threshold determines inside or outside. |
| `root` | `Element\|Document\|null` | `null` | Defines the observation viewport. |
| `rootMargin` | `string` | `0px` | Expands or contracts the root rectangle. Accepts pixels or percentages. |
| `scrollMargin` | `string` | Native default of `0px` | Adjusts clipping by nested scroll containers in supporting browsers. Accepts pixels or percentages. |
| `debug` | `boolean` | `false` | Draws a fixed viewport guide based on the lowest threshold. |
| `logger` | `SentinelLogger` | Unset | Receives diagnostic events for this instance. |

Sentinel treats a target as inside when the native sample is intersecting and its ratio is at least the lowest threshold. At `0.5`, at least half of the target's area must intersect the observation area. Margins can extend that area beyond the visible panel. At `0`, contact with the observer boundary can count as an intersection. A target taller than its root may never reach a high threshold. [Intersection Observer thresholds](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API#thresholds)

The browser sorts threshold arrays and treats an empty array like `[0]`. With `[0.25, 0.5, 0.75]`, crossing any of those ratios can produce a `progress` sample. Enter and leave still use `0.25`. The underlying API samples geometric intersection at threshold crossings, so use the entry's ratio as a measurement at that sample. [Native observer behavior](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver)

Use `scrollMargin: '0px 96px'` to start observing items before they enter a horizontal carousel.

> [!NOTE]
> Older browsers ignore `scrollMargin`, and nested clipping can differ with an explicit root. For a single scroll container, pass it as `root` and use `rootMargin` when you need the older API. [Native scroll margin](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver/scrollMargin)

To inspect the options and native observer, read `instance.config` and `instance.observer`. For example, `instance.observer.thresholds` gives the browser's sorted thresholds. Use the methods below to manage watches and settings. `refresh()` and `setThreshold()` replace the native observer.

## Styled diagnostics with Logcad

The adapter is included in Sentinel 0.3.0. To try it before the release, install a tarball built from this checkout.

Install Logcad alongside Sentinel and pass the adapter to the instance where you want verbose console output.

```sh
npm install @staticcanvas/logcad@^0.7.0
```

```js
import Logcad from '@staticcanvas/logcad';
import { Sentinel } from '@staticcanvas/sentinel';
import { createSentinelLoggerLogcad } from '@staticcanvas/sentinel/adapters/logcad';

const sentinel = new Sentinel({
  logger: createSentinelLoggerLogcad(Logcad, { label: 'Card visibility' }),
});
const stop = sentinel.watch('.card');
```

The logger reports observer creation and refresh, watch registration and explicit cleanup, applied enter and leave states, and disconnect. Details include counts, thresholds, or intersection ratios. The first sample can produce an initial enter or leave. Diagnostic details omit DOM elements, selector strings, and application data.

The adapter defaults to console output. Set `trace: true` to include call stacks or `persistHistory: true` to enable Logcad’s browser history and `debuglog` events. Omit `logger` to disable diagnostics. Use `debug: true` separately to draw the viewport guide.

To use another logging service, pass a synchronous `logger(action, message, detail)` callback. Sentinel ignores exceptions thrown by that callback so observation and cleanup can continue.

## Methods

{{< signature "watch(targets, options?)" "WatchCleanup" >}}

Targets can be a CSS selector, an element, or an iterable such as a `NodeList`, array, or set. `null` and `undefined` match no targets. Selectors resolve against the document at the time of the call. To scope the query to a panel or shadow root, pass an element or the result of that root's `querySelectorAll()`.

> [!NOTE]
> Calling `watch()` again with default options replaces the previous default watch on each matching target. Set `independent: true` to keep separate registrations on the same target.

| Method | Behavior |
| --- | --- |
| `watch(targets, options?)` | Registers a watch for each target and returns a callable `WatchCleanup`. |
| `once(targets, callback)` | Calls `callback(element, entry)` once per target. Returns a `WatchCleanup`. |
| `observeOnce(targets, options?)` | Applies watch options with `once: true`. Returns a `WatchCleanup`. |
| `reveal(targets, name, options?)` | Toggles `animate-<name>`. Pass watch options as the second argument to supply your own classes. Returns a `WatchCleanup`. |
| `scene(targets, { children, addClass, stagger = 100 })` | On first entry, adds one class to the matching children in DOM order. The returned function cancels pending child effects. |
| `lazyLoad(targets)` | Applies `data-src`, `data-srcset`, and `data-bg` when present at first entry. |
| `unwatch(targets)` | Removes the default and independent watches on each matching target from the instance observer and cancels their pending transitions. |
| `refresh()` | Recreates the observer for current targets. Call `watch()` again to register new DOM nodes. |
| `setThreshold(value)` | Recreates the observer with a new threshold. |
| `debug(enable = true)` | Shows or hides the viewport guide. Its line sits at `(1 - lowestThreshold) × 100%` of viewport height. Use the guide for orientation. The observer uses target area to evaluate the threshold. |
| `disconnect()` | Cancels watches, pending scene work, and active counter animations. Removes the guide. |
| `emit(name, detail = {})` | Dispatches a `CustomEvent` on `document` with the supplied `detail`. |
| `plugin(install)` | Calls the installer with this instance and returns its typed result. |

`on(targets, options?)`, `toggle(targets, options?)`, and `stagger(targets, options?)` are aliases for `watch()`. Set `options.delay` to space out transitions.

`WatchCleanup` is a callable handle. Call it to stop the watches created by that call, or call `cleanup.unwatch(element)` to stop just one target. A cleanup from an older registration cannot remove its replacement. Core cleanup leaves classes, image sources, and backgrounds already applied to the DOM. Use the plugin's cleanup function when the plugin also restores styles.

`refresh()` and `setThreshold()` cancel pending watch transitions and re-observe the elements that are still registered. Regular watches retain their previous visibility state across the refresh. A watch with a `reset` callback starts with a fresh state. Register new or replacement DOM nodes explicitly with `watch()`.

## Independent watches

Use `independent: true` when a component needs its own effect on a target another component already watches. Both watches share the instance’s observer, root, and thresholds. Dwell registers independently by default, so the watch that sets the visibility class can register first.

~~~js
import { Sentinel } from '@staticcanvas/sentinel';
import { dwell } from '@staticcanvas/sentinel/plugins/dwell';

const observer = new Sentinel({ threshold: 0.5 });
const stopHighlight = observer.watch('.card', { inView: 'visible' });
const stopDwell = observer.plugin(dwell)('.card', {
  onDwell(element) {
    element.classList.add('seen');
  },
});

// Call stopHighlight.unwatch(card) to release one card's highlight.
// Call stopHighlight() or stopDwell() to release that entire registration.
~~~

Immediate callbacks run in registration order for each target and sample. Within each watch, `progress` runs before its visibility callback. Delayed effects run on their own timers. Use separate class names or combine effects in one watch if they need to coordinate the same DOM changes.

Adding a watch requests a fresh observer sample. A one-shot watch removes only its own registration. The native observer releases a target when its last watch ends. Each cleanup function owns only the registrations from its original call.

## Watch options

| Option | Type | Default | Behavior |
| --- | --- | --- | --- |
| `addClass`, `inView`, `outView` | `string` | Unset | `addClass` and `inView` apply while inside. `outView` applies while outside. Separate multiple classes with spaces. |
| `enter`, `leave` | `(element, entry) => void` | Unset | Receive the target and native observer entry. The first sample initializes the corresponding state. |
| `once` | `boolean` | `false` | Ends this watch on the target before calling its first `enter` callback. An initial outside sample can still call `leave`. |
| `independent` | `boolean` | `false` | Creates a separate registration alongside the target’s other watches. |
| `delay` | `number` | `0` | Milliseconds multiplied by each target's zero-based registration index. A reversal can cancel a pending regular transition. A pending one-shot entry survives a later exit until the watch is explicitly removed or refreshed. |
| `progress` | `(element, ratio, entry) => void` | Unset | Receives native observer entries, including the initial sample, before the visibility callbacks. |
| `reset` | `WatchResetCallback` | Unset | Receives `(element, 'remove')` when a registration ends, including replacement, one-shot completion, and disconnection. Receives `(element, 'refresh')` when re-observed. The next sample initializes visibility again. |

Core watch callbacks are synchronous functions invoked from asynchronous observation or timer deliveries. Sentinel reports synchronous callback errors and continues processing other registrations. Handle promise rejections in your callback or use [ViewTask](../plugins/#viewtask) for abortable asynchronous work.
