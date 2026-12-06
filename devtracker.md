# Sentinel DevTracker and Agent Instructions

## Bugkb

- Server: 192.168.20.110
- port:8090

## Keeping local main in sync

- Use GitHub as `origin`. Check `origin/main` before updating local `main` or opening a release pull request from `develop`.

## **REPO INSTRUCTIONS**

### **TASKS:**

Track new work in the task list below as a standalone task or as tasks under an epic. If a task is not in its proper category, move it to the correct section. If a task item is incomplete, relies on a temporary workaround rather than best practices, or represents a simple implementation instead of the ideal advanced method, add an inline comment block starting with `> **After Thought:**` or `> **Note!**` detailing alternatives, potential issues, or future design considerations.

### **SKILL HARNESS:**

Refer to the `fluent-ui-v1` skill for all UI/UX tasks. Refer to the `phellams-aa` skill for PowerShell automation, TUI design, and C# compilation tasks. Refer to the `phellams-htpine` skill for HTMX and Alpine.js dashboard development. Refer to the `context-source/` directory for extended project knowledge and architectural lessons learned.

### **VERSIONING:**

Refer to the `fluent-ui-v1` versioning strategy for SemVer tags and releases. **Git Workflow:** The build version can only be incremented by `major`, `minor`, or `patch` levels; otherwise, the validation process will fail.

### **CHANGELOG:**

Keep an active `CHANGELOG.md` file referring to `fluent-ui-v1` standards.

### **CONTEXT DIRECTORY:**

Use the `context-source/` folder to store AI-related PDRs, context files, and lessons learned. Maintain `extended-knowledge-lessons-learned-building-powershell-asciiam.md` as the active log of project insights, which will be compiled into the v1 knowledge base for future runs.

### **DEV ENVIRONMENT AUTOMATION (`devt`):**

Use the integrated `devt` utility module located at [tools/devt](file:///mnt/g/devspace/projects/web/_repo/staticcanvas/asciiam/tools/devt) to compile tasks, sync checkmarks/notes, generate changelogs, diff branches, and automate commit validation.

## **GIT WORKFLOW:**

## **BRANCHES:**

Create a new branch (e.g., `feat/`, `fix/`, etc.) from `develop` or spin up an agent worktree branch under `agent/`. Use descriptive names like `feat/component/icon-improve-hash`.

### **PULL REQUESTS:**

Create a draft GitHub pull request targeting `develop` for feature work. Include the change, implementation strategy, and validation results.

### **LABELS & ASSIGNMENT:**

Assign pull requests and tasks to the user specified in the git configuration. Add appropriate workflow labels and delete the source branch after merging.

### **BRANCH REMINDERS:**

Run `git pull origin develop` before creating a new branch or worktree directory.

### **OUTSTANDING COMMITS:**

If a feature is complete, commit and push outstanding changes.

### **_DIFFICULTY:_**

🔴 - `very-hard` | 🟠 - `moderate` | 🟡 - `easy` | 🟢 - `very-easy`

### **_SCOPE:_**

- 💡 - `Concepts-skip-from-task-list-unless-asked`
- 🌟 - `feature-appears-only-on-primary-tasks`
- 🦀 - `bug-appears-only-on-primary-bug`
- 🪲 - `bug-fixed-appears-only-on-primary-bugfix`
- 🩹 - `fix-only-appears-on-primary-tasks`

### **_COMPLETE:_**

- ⏳ - `pending/not-started`
- 🌀 - `working-on`
- ✔️ - `partially-complete`
- ❓ - `working-but-with-issues`
- ✅ - `complete`

### **_PRIORITY:_**

- 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 - `priority-of-tasks`

> Tasks should follow this convention:
>
> - `[ ] {{DIFFICULTY}} {{SCOPE}} {{COMPLETE}} {{PRIORITY}} **TASK CATEGORY** - Description`
>   - `[ ] {{DIFFICULTY}} {{SCOPE}} {{COMPLETE}} {{PRIORITY}} **_SUB-TASK CATEGORY_** - Description`
>     `> **_NOTE!_** - Note content`

## **Tasklist**

### Initial migration

- [x] Make Sentinel the package, class, and bundle name. Keep the original source import path available.
- [x] Fix observer cleanup, refresh, and one-shot callbacks. Connect the implemented plugins to the public API.
- [x] Adapt Hawk’s full CI, including package checks, browser tests, coverage, releases, and GitHub Pages. Add Rivet configuration.
- [x] Build searchable Hugo documentation with a live playground and exercise it with real browser tests. Add extensive unit coverage and update both READMEs.

Local verification covers strict JSDoc type checking, packaged declarations, core and plugin unit coverage, the five Chromium docs tests, and the npm and JSR staging checks.

### Epic · Complete the GitHub cutover and first release

- [x] 🟡 ✅ 8️⃣ **Migration audit** — Compare GitLab and GitHub refs, inventory the historical release contract, and verify the hosted PR and development checks. Record the CI parity table and classify remaining GitLab references in `.github/CI.md`.
- [x] 🟠 ✅ 8️⃣ **Release artifacts** — Verify the ZIP and tar.gz contain exactly the staged bundle and source map bytes. Add direct CDN links and usage examples to the release body. The local preview produced 16 attachments and verified all 15 SHA-256 entries. Both archive formats rejected stale and missing bundles.
- [ ] 🟠 ✔️ 8️⃣ **GitHub main and Pages** — Integrate the verified development branch into `main` when authorized and verify deployment against the configured Pages URL.
  > **Note!** — On 2026-12-06, GitHub reported `staticcanvas/sentinel` as the canonical repository. PR #2 was closed without merging, remote `main` pointed to the initial commit, and both spellings of the public Pages path returned HTTP 404. [PR #2](https://github.com/staticcanvas/sentinel/pull/2)
- [ ] 🟠 ✔️ 8️⃣ **Hosted publishing setup** — Configure the `release` environment and confirm tag rules. Activate Codecov and verify its OIDC upload. Configure npm trusted publishing, create and link the JSR package, and set its Readme Source.
  > **Note!** — The 0.3.0 audit found npm bootstrapped at 0.2.0, Codecov inactive, and only the `github-pages` environment listed on GitHub. The public JSR package endpoint returned 404. npm trusted publishing still needs verification in package settings.
- [ ] 🟡 ✔️ 8️⃣ **0.3.0 hosted CI** — Verify all required checks on PR #6 before tagging. Installing `unzip` in the pinned Playwright container restored Bun setup in the PR job. The changelog test fix still needs a hosted run. [PR #6 browser job](https://github.com/staticcanvas/sentinel/actions/runs/47672384432/job/146154268397?pr=6)
- [x] 🟡 🪲 ✅ 8️⃣ **Changelog browser regression** — Rivet regenerated the changelog and removed a sentence that the mobile navigation test expected. The test now checks rendered entries and follows the table of contents to its heading. Reproduced on `7b16ae6`. All 22 tests passed with retries disabled in the pinned Playwright image. BugKB `nzp1sr5ra5o8rzf`.
- [ ] 🟠 ⏳ 8️⃣ **First hosted release acceptance** — After publication is authorized, verify tag checks and all 16 release attachments, compare both published README files with the tagged source, and verify the live Downloads listing after a `main` deployment.

### Tasks

- [x] 🟡 ✅ 8️⃣ **JSR documentation coverage** — Preserve module descriptions in staged declarations, document exported types and functions, and validate every entry point with Deno. The local check documents all seven entry points and 87 symbol listings.
- [x] 🟠 🪲 ✅ 8️⃣ **Plugin lifecycle review** — Keep StickyManager scaling independent of its observed geometry, scope Waypoints to registered sections, cancel stale counter frames, restore Spotlight styles on teardown, add LiveTargets attribute filtering, and notify callers when ActiveItem clears a selection.

- [x] 🟡 🌟 ✅ 6️⃣ **Optional Logcad diagnostics** — Add an opt-in logger callback and a separate Logcad adapter for observer, watch, and visibility events.

- [ ] 🟡 ⏳ 4️⃣ **Workspace drafts** — Review the local Jekyll documentation and candidate plugin files for Hugo integration and public API suitability before including them in a release.
- [x] 🟠 🌟 ✅ 7️⃣ **Foxin Search for the Hugo docs** — Generate a search index with heading anchors and use a keyboard-accessible Foxin Search palette with locally bundled Lunr.

### Plugin audit

- [x] 🟠 🌟 ✅ 7️⃣ **Dwell** — Add one-shot foreground visibility qualification for seen states and similar interfaces. Cover interruption, cleanup, packaged JSDoc types, and a working playground example.

Each plugin should solve a repeated user or author problem, keep its policy out of the core, and document ownership of observers, listeners, or styles. Give new installers a typed example, a teardown contract, and a test that covers the behavior the caller would otherwise have to implement.

| Idea | Value | Decision |
| --- | --- | --- |
| Dwell | Prevents a quick scroll past content from marking it as seen. Coordinates the intersection, foreground tab, and timer. | Ship as a one-shot plugin under the aggregate and dedicated import paths. |
| Media visibility | Can stop offscreen video from competing for attention or continuing playback. User-initiated playback and Picture-in-Picture need clear treatment. | Revisit with a playback ownership model and a concrete video-feed example. |
| CSS variable progress | Provides a concise way to drive styles from visibility. The existing ScrollSync update callback can set a CSS variable directly. | Use ScrollSync for this recipe. |
| Counter draft | Counts to a number on entry. The shipped Counter already handles cancellation and reduced motion. | Keep the existing Counter API. |
| Themed reveals and parallax | Reveal classes already provide the styling hook. Continuous parallax needs separate scroll-position tracking and a reduced-motion policy. | Use CSS with `reveal()` for themes. Revisit parallax with a specific example and a performance target. |

The existing Waypoints, ScrollSync, and Counter helpers cover section navigation, ratio-driven UI, and metrics animation. Spotlight and StickyManager remain opt-in presentation tools. Their cleanup functions restore styles applied by the plugin.

### Integration scenarios and plugin tiers

- [x] 🟠 🌟 ✅ 7️⃣ **Extra plugin entry point** — Ship LoadMore and PauseMedia as separately imported, experimental helpers. Exercise feed re-entry, errors and teardown, user-owned playback, and presentation modes.
- [x] 🟠 🌟 ✅ 7️⃣ **Independent watches** — Allow separate effects on one target through opt-in registration. Define ordering and scoped teardown, and exercise Dwell alongside an independent visual watch.

| Scenario | Friction to reproduce | Fit and decision |
| --- | --- | --- |
| Static product page with reveal effects and responsive imagery | Content must stay readable when scripting or motion is unavailable. An image might need to load before the viewport reaches it. | Use CSS and native image lazy loading where possible. Existing core covers one-shot reveals and margin-based observation for backgrounds. |
| Nested panel with cards of unequal heights | A threshold that works for a short card can be unreachable for a card that is taller than its root. | Document lowered thresholds and observing a small marker. The browser's intersection ratio is already available through the core. |
| Filtered or appended list | Refreshing an observer after appending a node leaves it unobserved. Disposing one appended card should leave its siblings registered. | Register appended nodes when the renderer creates them. The lifecycle test covers explicit registration and removal. Revisit mutation-based observation when a caller lacks a mount or update hook. |
| Component combines a class effect and a telemetry callback on one target | Two default watches on the same target replace each other. | Opt into an independent watch for each separately owned effect. They share the native observer and each call can remove only its registrations. |
| Results feed with a slow or failed page request | Leaving and re-entering the footer marker can trigger a duplicate load. A short result page can leave the marker visible after a successful load. | Extra plugin. LoadMore joins requests in flight and provides a manual fallback for retry and persistent intersection. The app owns pagination, rendering, and end-of-feed state. |
| Video feed and Picture-in-Picture | Inline playback continues offscreen. A naive visibility callback also pauses intentionally promoted video. | Extra plugin. PauseMedia pauses inline video and exempts reported presentation modes. The viewer or app controls resumption. |
| Documentation navigation and reading progress | The visible fraction of one section is different from the distance through the document. | Waypoints already covers section navigation. Use ScrollSync for target visibility and CSS scroll-linked animation or a dedicated scroll calculation for document progress. |

The package root is the stable observation engine. The stable plugins stay opt-in under `/plugins`. The `/plugins/extra` entry and its individual subpaths identify experimental behavior and keep it independent from stable plugin imports.

Promote an extra when it has a defined behavior contract, a documented teardown path, a typed consumer example, and repeatable tests for its target workflows and supported browser behavior. Add the stable export at promotion and retain the extra import as a compatibility alias. LoadMore needs experience with different pagination layouts and error recovery. PauseMedia needs playback checks across browsers and native fullscreen and Picture-in-Picture controls.

### Epic · Simplify observation and support dynamic apps

Keep the current JavaScript modules, published entrypoints, and public helpers. Teach `watch()` and its returned cleanup first. Preserve callback order, fresh samples for new watches, and the distinction between default and independent registrations.

- [x] 🟠 🩹 ✅ 9️⃣ **Registration ownership** — Release each cleanup handle's target references on cleanup, removal, replacement, and one-shot completion. Share instance teardown between pending scene work and active counter animations.
- [x] 🟠 🪲 ✅ 9️⃣ **Dwell and counter lifecycle** — Dwell coexists with a default watch in either registration order. Disconnect cancels active counter animations. Unit regressions cover both behaviors.
- [x] 🟠 🪲 ✅ 8️⃣ **Offscreen playback** — Recheck visibility when playback starts. Inline video and offscreen restarts passed in Chromium, Firefox, and WebKit. Unit tests cover presentation exemptions. Native fullscreen and Picture-in-Picture controls remain part of the criteria for promoting PauseMedia.
- [x] 🟠 🌟 ✅ 8️⃣ **Dynamic note-list recipe** — Show one observer for a scroll panel, explicit registration and cleanup for mounted and recycled rows, and app-owned seen state keyed by note ID. The browser test runs the published recipe in Chromium, Firefox, and WebKit.
- [x] 🟡 ✅ 7️⃣ **API quick start** — Lead with the `watch()` lifecycle, group compatibility aliases in the API reference, and explain how browser apps register new nodes after mounting or hydration.

### Epic · Expand the observation toolkit

Keep the package root independent of plugins. Ship five additions through `/plugins` and five through `/plugins/extra`. Use the instance's observer where its configuration covers the plugin. Keep watches independent and verify cancellation, refresh, browser fallbacks, and typed package exports. Build, test, and merge each feature branch into `develop` after verification.

- [x] 🟠 ✅ 9️⃣ **Observer efficiency and nested roots** — Avoid allocating a temporary watch array and read the threshold once per dispatch. Ignore malformed non-target values and forward native `scrollMargin`. A Node 24.18.0 microbenchmark with a mock observer, 3,000 targets, six independent watches per target, and 80 replacement passes measured 107.1 ms before and 101.4 ms after across nine timed runs per version.
- [x] 🟠 🌟 ✅ 9️⃣ **VisibilityStore** — Expose a framework-neutral snapshot and subscription for visible elements.
- [x] 🟠 🌟 ✅ 8️⃣ **VisibleTime** — Accumulate foreground exposure across multiple intervals.
- [x] 🟠 🌟 ✅ 8️⃣ **ViewTask** — Provide an abortable working interval for each visible target.
- [x] 🟡 🌟 ✅ 7️⃣ **LazySources** — Apply deferred picture and image source attributes in request-safe order.
- [x] 🟠 🌟 ✅ 8️⃣ **Hysteresis** — Use separate entry and exit ratios to stabilize boundary effects.
- [x] 🟠 🌟 ✅ 9️⃣ **LiveTargets** — Keep selector registrations in sync with a scoped DOM subtree.
- [x] 🟠 🌟 ✅ 7️⃣ **PauseAnimations** — Pause managed Web Animations while their targets are outside the observation area.
- [x] 🟠 🌟 ✅ 8️⃣ **ViewBudget** — Limit how many visible targets can hold active work at a time.
- [x] 🟠 🌟 ✅ 7️⃣ **ExposureBatch** — Qualify impressions and deliver them in bounded batches.
- [x] 🟠 🌟 ✅ 8️⃣ **ActiveItem** — Select a target by its last sampled visible ratio with predictable tie-breaking.
- [x] 🟠 ✅ 9️⃣ **Toolkit acceptance** — Verified installed ESM plugin groups, typed consumers, CommonJS and UMD core exports, release archives, and a JSR dry run. Passed 43 unit tests and 22 browser tests. Chromium and Firefox expanded nested clips for both viewport and explicit roots in the fixture. WebKit expanded them with the viewport root only. Sentinel matched the native observer in each engine.

### Epic · Exercise Sentinel in a docs page and a web app

The Chromium simulation used a docs panel with Setup, Options, and Example all visible, plus an app panel that reused one visible row for a different record. Waypoints selected Example on the initial sample and provided no state for assistive technology. LiveTargets recorded the Draft row once and skipped the Published record when the same element was reused.

- [x] 🟠 🌟 ✅ 9️⃣ **Documentation navigation** — Waypoints supports opt-in `selection: 'first-visible'` and `ariaCurrent: true`. The last-entered default is preserved. Verified initial selection and both scroll directions in Chromium, Firefox, and WebKit, with a unit regression for scoped cleanup.
- [x] 🟠 🌟 ✅ 9️⃣ **Recycled app rows** — LiveTargets accepts `getKey(element)` and replaces the watch when a mutation changes the record key. Chromium, Firefox, and WebKit each recorded both records bound to the same element. Unit checks covered unchanged keys and teardown.

The JSR dry run with Deno 2.6.7 initially panicked with “Text changes were overlapping” while rewriting a nested JSDoc type import. Moving the import to a standalone `WatchCleanup` typedef preserved the type and passed the dry run and documentation checks.
