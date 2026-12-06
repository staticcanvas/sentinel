# Sentinal

_Sentinal uses IntersectionObserver to coordinate visibility, lazy loading, and scroll effects across browser interfaces._

[![CI](https://img.shields.io/github/actions/workflow/status/staticcanvas/sentinal/ci.yml?branch=main)](https://github.com/staticcanvas/sentinal/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/github/license/staticcanvas/sentinal)](LICENSE)

## Overview

Register a selector, element, or iterable and receive enter, leave, or native intersection-ratio updates. Sentinal shares one observer per instance and provides cleanup functions for individual registrations. A root element lets you watch content inside a scrollable panel.

The [documentation](https://staticcanvas.github.io/sentinal/) includes a live playground, full API reference, plugin examples, and release downloads. The playground loads the built ESM bundle and doubles as a browser test fixture.

## Installation

After the first package release:

```sh
bun add @staticcanvas/sentinal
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
| `new Sentinal(options?)` | Creates a browser observer with configurable threshold, root, and root margin. |
| `watch(targets, options?)`, `once(targets, callback)` | Registers visibility behavior and returns a cleanup function. |
| `reveal(targets, animation, options?)`, `scene(targets, options)` | Toggles animation classes or staggers child classes. |
| `lazyLoad(targets)` | Assigns sources or backgrounds when targets enter view. |
| `refresh()`, `setThreshold(value)` | Recreates observation for current targets. |
| `unwatch(targets)`, `disconnect()` | Cancels target registrations or the entire observer. |
| `plugin(install)` | Installs optional instance-level effects. Import bundled installers from `@staticcanvas/sentinal/plugins`. |

The source includes JSDoc for the constructor, methods, and public types. The package includes generated declarations for ESM and CommonJS consumers. [Full API reference](https://staticcanvas.github.io/sentinal/api/)
