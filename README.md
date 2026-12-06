# Sentinal

Sentinal is a framework-agnostic browser library for turning element visibility into application behavior.

[![CI](https://img.shields.io/github/actions/workflow/status/staticcanvas/sentinal/ci.yml?branch=main)](https://github.com/staticcanvas/sentinal/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/github/license/staticcanvas/sentinal)](LICENSE)

## Overview

Sentinal builds on `IntersectionObserver`. Use `watch()` with a selector, element, or iterable to receive enter, leave, or intersection-ratio updates in the viewport or a scroll container. Keep the returned cleanup function with the registration so static pages and dynamic apps can stop watching targets when they are removed or reused.

Optional plugins load responsive images, track foreground visibility time, and cancel work when a target leaves view. Experimental plugins follow DOM changes, limit active work, and select the most visible item from the latest samples. [Stable plugins](https://staticcanvas.github.io/sentinal/plugins/) · [Experimental plugins](https://staticcanvas.github.io/sentinal/extra-plugins/)

The docs include a live playground, API reference, and release downloads. [Documentation](https://staticcanvas.github.io/sentinal/)

## Installation

For a published release, install from npm or JSR.

```sh
bun add @staticcanvas/sentinal
npm install @staticcanvas/sentinal
deno add jsr:@staticcanvas/sentinal
```

For a source build, run `bun install --frozen-lockfile` and `bun run build`. The staged package is in `dist/sentinal/`.

## Quick start

```js
import { Sentinal } from '@staticcanvas/sentinal';

const sentinal = new Sentinal({ threshold: 0.4 });
const stop = sentinal.watch('.card', { inView: 'visible' });
```

Call `stop()` when the cards unmount and `sentinal.disconnect()` when the instance is no longer needed. In a dynamic app, pass each mounted element directly to `watch()` and keep its cleanup with the component. [Dynamic note-list recipe](https://staticcanvas.github.io/sentinal/recipes/#observe-a-dynamic-note-list)

## Development

Use the Bun version in `package.json` and the Node version in `.nvmrc` for unit tests and coverage. The docs require Hugo 0.156.0 or later. Install Chromium for the browser suite with `bun --bun playwright install chromium`.

```sh
bun install --frozen-lockfile
bun run lint
bun run check:types
bun run test:coverage
bun run docs:serve
```

Open `http://127.0.0.1:4173/sentinal/` for the local docs. Run `bun run test:e2e` to build and test the docs under the GitHub Pages project path. Release commands and hosted setup are in the [CI guide](.github/CI.md).

## License

[MIT](LICENSE)

## API reference

| Call | Purpose |
| --- | --- |
| `new Sentinal(options?)` | Creates a browser observer with thresholds, a root, and native root and scroll margins. |
| `watch(targets, options?)`, `once(targets, callback)` | Registers visibility behavior and returns a cleanup function. |
| `observeOnce(targets, options?)` | Applies watch options and removes each registration at first entry. |
| `reveal(targets, animation, options?)`, `scene(targets, options)` | Toggles animation classes or staggers child classes. |
| `lazyLoad(targets)` | Assigns sources or backgrounds when targets enter view. |
| `refresh()`, `setThreshold(value)` | Recreates observation for current targets. |
| `unwatch(targets)`, `disconnect()` | Removes all main-observer watches on matching targets or tears down the instance and its pending work. |
| `debug(enable?)`, `emit(name, detail?)` | Controls the viewport guide or dispatches a document event. |
| `plugin(install)` | Installs optional instance-level effects. Import bundled installers from `@staticcanvas/sentinal/plugins`. |

The source includes JSDoc for the constructor, methods, and public types. The package includes generated declarations for ESM and CommonJS consumers. [Full API reference](https://staticcanvas.github.io/sentinal/api/)
