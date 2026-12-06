<div align="center">

<img src="docs/static/assets/sentinel-mark.svg" width="128" height="128" alt="Sentinel logo" />

# **Sentinel**._js_

_A framework-agnostic browser library for responding to changes in element visibility._

[![MIT License](https://img.shields.io/badge/license-MIT-8c4026?style=flat-square&logo=github&labelColor=151515&logoColor=edaa85)](LICENSE)
[![GitHub Actions](https://img.shields.io/github/actions/workflow/status/staticcanvas/sentinel/ci.yml?branch=main&style=flat-square&logo=githubactions&labelColor=151515&logoColor=edaa85)](https://github.com/staticcanvas/sentinel/actions/workflows/ci.yml)
[![GitHub issues](https://img.shields.io/github/issues/staticcanvas/sentinel?style=flat-square&logo=github&labelColor=151515&color=8c4026&logoColor=edaa85)](https://github.com/staticcanvas/sentinel/issues)
[![GitHub releases](https://img.shields.io/badge/GitHub-Releases-8c4026?style=flat-square&logo=github&labelColor=151515&logoColor=edaa85)](https://github.com/staticcanvas/sentinel/releases)

[![npm version](https://img.shields.io/npm/v/@staticcanvas/sentinel?style=flat-square&logo=npm&labelColor=151515&color=8c4026&logoColor=edaa85)](https://www.npmjs.com/package/@staticcanvas/sentinel)
[![npm weekly downloads](https://img.shields.io/npm/dw/@staticcanvas/sentinel?style=flat-square&logo=npm&labelColor=151515&color=8c4026&logoColor=edaa85)](https://www.npmjs.com/package/@staticcanvas/sentinel)
[![JSR version](https://img.shields.io/jsr/v/%40staticcanvas/sentinel?style=flat-square&logo=jsr&labelColor=151515&color=8c4026&logoColor=edaa85)](https://jsr.io/@staticcanvas/sentinel)
[![jsDelivr](https://img.shields.io/badge/CDN-jsDelivr-8c4026?style=flat-square&logo=jsdelivr&labelColor=151515&logoColor=edaa85)](https://www.jsdelivr.com/package/npm/@staticcanvas/sentinel)

[![Documentation](https://img.shields.io/badge/docs-get_started-8c4026?style=flat-square&labelColor=151515)](docs/content/getting-started.md)
[![API reference](https://img.shields.io/badge/docs-API_reference-8c4026?style=flat-square&labelColor=151515)](docs/content/api.md)

</div>

---

## **Overview**

Sentinel builds on `IntersectionObserver`. Use `watch()` with a selector, element, or iterable to receive enter, leave, or intersection-ratio updates in the viewport or a scroll container. Keep the returned cleanup function with the registration so static pages and dynamic apps can stop watching targets when they are removed or reused.

Optional plugins load responsive images, track foreground visibility time, and cancel work when a target leaves view. Experimental plugins follow DOM changes, limit active work, and select the most visible item from the latest samples. [Stable plugins](https://staticcanvas.github.io/sentinel/plugins/) · [Experimental plugins](https://staticcanvas.github.io/sentinel/extra-plugins/)

The docs include a live playground, API reference, and release downloads. [Documentation](https://staticcanvas.github.io/sentinel/)

Pass an optional logger to inspect watch registration, visibility changes, and cleanup. The Logcad adapter provides styled DevTools output. [Styled diagnostics](docs/content/api.md#styled-diagnostics-with-logcad)

<details>
<summary><strong>Table of contents</strong></summary>

- [Overview](#overview)
- [Installation](#installation)
- [Quick start](#quick-start)
- [API reference](#api-reference)
- [Development](#development)
- [License](#license)

</details>

## **Installation**

For a published release, install from npm or JSR.

```sh
bun add @staticcanvas/sentinel
npm install @staticcanvas/sentinel
deno add jsr:@staticcanvas/sentinel
```

For a source build, run `bun install --frozen-lockfile` and `bun run build`. The staged package is in `dist/sentinel/`.

## **Quick start**

```js
import { Sentinel } from '@staticcanvas/sentinel';

const sentinel = new Sentinel({ threshold: 0.4 });
const stop = sentinel.watch('.card', { inView: 'visible' });
```

Call `stop()` when the cards unmount and `sentinel.disconnect()` when the instance is no longer needed. In a dynamic app, pass each mounted element directly to `watch()` and keep its cleanup with the component. [Dynamic note-list recipe](https://staticcanvas.github.io/sentinel/recipes/#observe-a-dynamic-note-list)

## **API reference**

| Call                                                              | Purpose                                                                                                    |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `new Sentinel(options?)`                                          | Creates a browser observer with thresholds, a root, and native root and scroll margins.                    |
| `watch(targets, options?)`, `once(targets, callback)`             | Registers visibility behavior and returns a cleanup function.                                              |
| `observeOnce(targets, options?)`                                  | Applies watch options and removes each registration at first entry.                                        |
| `reveal(targets, animation, options?)`, `scene(targets, options)` | Toggles animation classes or staggers child classes.                                                       |
| `lazyLoad(targets)`                                               | Assigns sources or backgrounds when targets enter view.                                                    |
| `refresh()`, `setThreshold(value)`                                | Recreates observation for current targets.                                                                 |
| `unwatch(targets)`, `disconnect()`                                | Removes all main-observer watches on matching targets or tears down the instance and its pending work.     |
| `debug(enable?)`, `emit(name, detail?)`                           | Controls the viewport guide or dispatches a document event.                                                |
| `plugin(install)`                                                 | Installs optional instance-level effects. Import bundled installers from `@staticcanvas/sentinel/plugins`. |

The source includes JSDoc for the constructor, methods, and public types. The package includes generated declarations for ESM and CommonJS consumers. [Full API reference](https://staticcanvas.github.io/sentinel/api/)

## **Development**

Use the Bun version in `package.json` and the Node version in `.nvmrc` for unit tests and coverage. The docs require Hugo 0.156.0 or later. Install Chromium for the browser suite with `bun --bun playwright install chromium`.

```sh
bun install --frozen-lockfile
bun run lint
bun run check:types
bun run test:coverage
bun run docs:serve
```

Open `http://127.0.0.1:4173/sentinel/` for the local docs. Run `bun run test:e2e` to build and test the docs under the GitHub Pages project path.

Run `bun run release:npm` to build and validate the staged package and save the npm tarball to `dist/`. The manual publish procedure and hosted setup are in the [CI guide](.github/CI.md#publish-npm-manually).

## **License**

[MIT](LICENSE)
