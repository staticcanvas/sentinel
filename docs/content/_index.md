+++
title = "Sentinal"
description = "Use IntersectionObserver for visibility callbacks, scroll reveals, and lazy loading. Add opt-in plugins when you need more."
linkTitle = "Overview"
+++

## Watch an element

~~~js
import { Sentinal } from '@staticcanvas/sentinal';

const sentinal = new Sentinal({ threshold: 0.5 });
sentinal.watch('.card', { inView: 'is-visible' });
~~~

The `is-visible` class follows whether at least half the card is in view.
