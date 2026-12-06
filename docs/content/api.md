+++
title = "API reference"
linkTitle = "API"
description = "Sentinal constructor options, observation lifecycle, and visibility callbacks."
api_reference = true
+++

## Constructor

{{< signature "new Sentinal(options?)" "Sentinal" >}}

The core exports both `Sentinal` and a default constructor. Imports work in ESM and CommonJS. Creating an instance requires a browser implementation of `IntersectionObserver`.

| Option | Type | Default | Behavior |
| --- | --- | --- | --- |
| `threshold` | `number\|number[]` | `0.25` | Ratios from 0 to 1. The lowest threshold determines inside or outside. |
| `root` | `Element\|Document\|null` | `null` | Defines the observation viewport. |
| `rootMargin` | `string` | `0px` | Expands or contracts the native observer root. |
| `scrollMargin` | `string` | `0px` | Adjusts clipping by nested scroll containers in supporting browsers. |
| `debug` | `boolean` | `false` | Draws a viewport guide based on the lowest threshold. |

At a threshold of `0.5`, a target enters when it intersects the root and at least half its area is visible. Arrays such as `[0.25, 0.5, 0.75]` give `progress` more opportunities to run. Enter and leave still use the lowest threshold, `0.25` in this example.

Use `scrollMargin: '0px 96px'` to start observing items before they enter a horizontal carousel.

> [!NOTE]
> Older browsers ignore `scrollMargin`, and nested clipping can differ with an explicit root. For a single scroll container, pass it as `root` and use `rootMargin` when you need the older API. [Native scroll margin](https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver/scrollMargin)

## Methods

{{< signature "watch(targets, options?)" "WatchCleanup" >}}

Targets can be a CSS selector, an element, or an iterable of elements. Selectors resolve against the document when you register or remove them. To scope targets to a panel, pass an element or the result of `panel.querySelectorAll()`.

> [!NOTE]
> Calling `watch()` again with default options replaces the previous default watch on each matching target. Set `independent: true` to keep separate registrations on the same target.

| Method | Behavior |
| --- | --- |
| `watch(targets, options?)` | Registers a watch for each target and returns a callable `WatchCleanup`. |
| `once(targets, callback)` | Calls the callback once per target when it enters. |
| `observeOnce(targets, options?)` | Applies watch options and stops after one entry. |
| `reveal(targets, name, options?)` | Toggles `animate-<name>`. You can also pass a watch options object as the second argument. |
| `scene(targets, { children, addClass, stagger })` | Adds a class to matching children when the section first enters. The default interval is 100 ms. The returned cleanup function cancels pending child effects. |
| `lazyLoad(targets)` | Applies `data-src`, `data-srcset`, and `data-bg` when present at first entry. |
| `unwatch(targets)` | Removes all watches on each matching target and cancels their pending transitions. |
| `refresh()` | Recreates the observer for current targets. Call `watch()` again to register new DOM nodes. |
| `setThreshold(value)` | Recreates the observer with a new threshold. |
| `debug(enable?)` | Toggles the viewport guide. |
| `disconnect()` | Cancels watches, pending scene work, and active counter animations. Removes the guide. |
| `emit(name, detail?)` | Dispatches a `CustomEvent` on `document`. |
| `plugin(install)` | Calls the installer with this instance and returns its typed result. |

`on()`, `toggle()`, and `stagger()` are compatibility aliases for `watch()`. Use `watch()` when writing a new registration.

## Independent watches

Use `independent: true` when a component needs its own effect on a target another component already watches. Both watches share the instance’s observer, root, and thresholds. Dwell registers independently by default, so the watch that sets the visibility class can register first.

~~~js
import { Sentinal } from '@staticcanvas/sentinal';
import { dwell } from '@staticcanvas/sentinal/plugins/dwell';

const observer = new Sentinal({ threshold: 0.5 });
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
| `once` | `boolean` | `false` | Ends this watch on the target after its first entry. |
| `independent` | `boolean` | `false` | Creates a separate registration alongside the target’s other watches. |
| `delay` | `number` | `0` | Milliseconds between targets in registration order. The first target has no delay. |
| `progress` | `(element, ratio, entry) => void` | Unset | Receives native observer entries, including the initial sample, before the visibility callbacks. |
| `reset` | `(element, reason) => void` | Unset | Releases per-target resources on `remove` or `refresh`. Removing a watch includes replacement and disconnection. On refresh, the first new sample calls the corresponding visibility callback. |
