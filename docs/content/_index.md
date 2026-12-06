+++
title = "Sentinel"
description = "Sentinel is a framework-agnostic browser library that runs code when elements enter or leave the viewport or a scroll container."
linkTitle = "Overview"
+++

## Watch an element

~~~js
import { Sentinel } from '@staticcanvas/sentinel';

const sentinel = new Sentinel({ threshold: 0.5 });
const stop = sentinel.watch('.card', { inView: 'is-visible' });
~~~

The `is-visible` class follows whether at least half the card is in view. Call `stop()` when the card is removed or reused.

Use optional plugins to load responsive images, track time in view, or cancel work when an element leaves. [Plugin examples](plugins/)
