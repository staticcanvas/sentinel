+++
title = "Sentinal"
description = "Sentinal uses IntersectionObserver for visibility callbacks, scroll reveals, and lazy loading. Optional plugins cover dwell timing, counters, and navigation highlighting."
linkTitle = "Overview"
+++

## Watch an element

~~~js
import { Sentinal } from '@staticcanvas/sentinal';

const sentinal = new Sentinal({ threshold: 0.5 });
sentinal.watch('.card', { inView: 'is-visible' });
~~~

The `is-visible` class follows whether at least half the card is in view.
