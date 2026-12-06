# JavaScript library architecture and release handoff

Use this file as an implementation brief in a JavaScript library repository. It covers a checkout that contains only source, a GitLab project moving to GitHub, and an existing GitHub project that needs its docs or release workflow finished.

**Prompt to paste into the destination repo**

> Read `js_architecture.md` and implement the applicable architecture, GitHub migration, documentation site, and release workflow in this repository. Use Foxin Search as the reference. Preserve this library’s public API and any existing package and release contracts. For new docs search, use Foxin Search unless I specify Hawk or the site already uses Pagefind. Run the applicable local checks and report any hosted settings or checks still pending. Prepare the first or next release for review. Ask before an operation that would publish a registry version, expose a site or repository, or rewrite shared history unless I have already authorized it.

## 1. Inspect the destination and establish its contract

Read the repo’s instructions and inspect the working tree, source, Git history, remotes, branches, tags, registries, docs, and automation. Preserve unrelated edits and the history of existing branches and published versions. For source-only repos, infer the API from source and usage examples, then create the missing project structure. Use the project’s actual license and attribution. If ownership, license, package name, visibility, or another publishing decision cannot be established, record the gap and keep implementing the independent work.

| Resolve before implementation | What to record |
| --- | --- |
| Repository identity | Project name and description, GitHub owner/repo, old GitLab path and Pages host if applicable, license, verified logo/banner, production/default and development branches, intended PR base |
| Package contract | npm and JSR names independently, current published and intended versions, supported runtimes, browser globals, exports and subpaths, dependencies and peers, CSS, types, CLI commands, registry and CDN channels |
| Build and release contract | Bundle stem, staging root, variants and source maps, version/tag convention, existing release notes and body, downloads and checksums, quality gates, workflow filename and environments |
| Docs contract | Existing generator, actual production URL and project subpath or custom domain, search engine, examples and demo, changelog source and data format |

For migrations, inspect the old pipeline with `git log --all -- .gitlab-ci.yml` and `git show <commit>:.gitlab-ci.yml`. Inspect referenced templates and helper scripts at their pinned revisions. Map every active job, trigger, artifact, permission and release step to its replacement or explain its disposition. Check GitHub’s branches, tags, releases, latest marker, and attachments independently. An incomplete historical import can be handled separately from the new workflow.

For a source-only checkout, establish the baseline build and package first, then add docs and CI, and prepare a release candidate from that working tree. For an existing migration, keep working pieces and use the same sequence to fill gaps. When GitHub work is authorized, validate a PR against the intended base, preserve existing branch history when integrating it, and wait for the production-branch run to verify Pages. Confirm the intended release commit separately before pushing any publish-triggering tag.

## 2. Establish the repository layout and build

Use this layout where the destination lacks an equivalent. Keep working conventions where they already meet the same contract.

| Path | Role |
| --- | --- |
| `src/` | Library source and public entry points |
| `example/` | Runnable consumer example when the library benefits from one |
| `themes/` | Public CSS and presets where the API includes them |
| `tests/` | Existing tests and coverage or focused checks for the public API and distribution |
| `tools/` | Build, changelog, release validation and publishing helpers |
| `docs/` | Hugo configuration, content, layouts, static assets and generated data inputs |
| `.github/workflows/ci.yml` | GitHub validation, release and Pages jobs |
| `.github/release-body-template.md` | Tracked release description and usage template |
| `package.json`, lockfile, `jsr.jsonc` | Development manifest, locked dependencies, and JSR configuration where applicable |
| `README.md`, `README-npm.md`, `LICENSE`, `CHANGELOG.md` | Contributor-facing overview, short registry README, license and canonical changelog |
| `dist/<bundle-stem>/`, `release-assets/`, `public/` | Generated publishable package, release attachments, and rendered website |

1. Establish a locked install and repeatable lint, test and build commands. Provide `docs:build`, `docs:serve` and `release:prepare` scripts for this layout. Use a supported Node runtime and the repo’s package manager. Use Vite library mode for a new build when it fits.
2. Preserve established entry points, runtime expectations and dependencies. For a new browser library that supports both scripts and modules, use Foxin Search’s regular and minified UMD and ESM bundles with maps. Keep any existing CJS support, secondary bundles, plugins, types, CSS relative imports and CLI commands. Document the real browser global and dependency load order.
3. Stage an isolated publishable package in `dist/<bundle-stem>/` for the Foxin Search layout. Give it a deliberate file allowlist, correct package-relative paths, npm exports and CDN fields, and an ESM entry for JSR. Include types, CLI executables, stylesheets and their imports wherever promised, plus the license. Copy `README-npm.md` to the staging root as `README.md`. A staged project can mark its checkout root `private` to prevent accidental publication and omit that flag from the staged manifest. If a project intentionally publishes from root, validate its actual package contents there.
4. Generate or copy declaration files along with the entry points when the package exposes types. Resolve imports in the staged package without access to the checkout’s `node_modules`, including type-only and optional dependencies. Preserve dependency licenses and externalization choices. Keep Hugo’s generated `public/` out of Vite’s package output. Ignore generated stages and local secrets according to the project’s conventions.
5. For a source-only library, add a focused smoke test that uses the public entry point. Exercise shipping browser code in its real environment when relevant. Add tests for regressions that the existing suite would miss, such as pack layout or a failed release upload followed by a retry.

## 3. Move the public surface to GitHub

Change the active repository, issues and homepage metadata in the package, and update READMEs, contribution directions, docs layouts and navigation, examples, badges, images, changelog sources, Rivet config and release helpers. Distinguish the library’s URLs from third-party links and valid historical references.

| GitLab path or badge | GitHub destination or equivalent |
| --- | --- |
| Project clone and browse | `https://github.com/<owner>/<repo>` and its Git clone URL |
| `/-/issues`, `/-/work_items`, `/-/merge_requests` | `/issues`, `/pulls`; use `/compare/<base>...<head>` for a comparison link |
| `/-/pipelines` | `/actions` or `/actions/workflows/<workflow>.yml` |
| `/-/releases/permalink/latest`, `/-/tags` | `/releases/latest`, `/tags` |
| `/-/blob/`, `/-/edit/`, `/-/commit/` | `/blob/`, `/edit/`, `/commit/`; check refs and paths |
| Raw files and Pages | `raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>` or verified asset host, and the configured GitHub Pages/custom URL |
| GitLab Shields badges and Codecov | GitHub workflow, issue, license, release or tag badges and `codecov.io/gh/<owner>/<repo>` when applicable |

Keep the project’s branding, package badges and registry names. Verify the actual logo/banner files. Replace obsolete GitLab runtime badges with Actions status or an equivalent output when an existing consumer needs one. For repeatable header migrations, use exact project matches, preserve styles and verify that a second preview produces no diff.

For a new repository README, Foxinsearch provides a header layout with a centered project logo, name and one-line description, followed by separate rows for repository, distribution and documentation badges. Use the destination project’s logo and colors, and include badges for its actual distribution channels. Link the getting-started and API badges to tracked docs source so they open from the README before Pages deploys. Keep registry README content in `README-npm.md` with absolute documentation links because the staged package does not ship the docs source.

If the library uses Rivet, set the correct provider and update its repo identity, assets and CI path scopes. Preview the installed wrapper’s behavior. If it regenerates obsolete GitLab README metadata, use its supported `-SkipReadmeMetadata` switch or fix the generator. Verify the separate Rivet bootstrap and the active Git credential helper where applicable. GX users can inspect the effective helper with `gx status`, check the selected token variable with `gx config`, and preview a helper change with `gx setup -TokenVar <ENV_VAR> -DryRun`. Keep tokens out of output and use a push dry run against the intended destination before the first authorized push.

After the final release-prep pass, scan both READMEs and the generated artifacts for old project URLs, Pages hosts, Shields/Codecov endpoints, `/-/` links, obsolete CI variables and artifact references. Check the staged diff as well as the worktree. Keep one canonical changelog, usually `CHANGELOG.md`, and regenerate the docs projection with the writer whose schema the Hugo template actually reads. For instance, Hawk’s shortcode expects a `markdown` field. A Rivet `versions` projection uses a different schema. Inspect both the checked-in data and the rendered changelog after regeneration.

Run the browser suite after the final changelog regeneration. For a navigation smoke test, assert that the rendered changelog contains entries and that its table of contents links to their heading IDs. Derive the link label and fragment from the rendered heading so the test still works when the generator rewrites release-note prose or changes the heading format. When the exact wording is under test, build the page from a fixed changelog fixture. Sentinel reproduced the mobile smoke-test failure after Rivet replaced a hand-written release note. [Sentinel PR #6 browser job](https://github.com/staticcanvas/sentinel/actions/runs/47672384432/job/146154268397?pr=6)

## 4. Build and verify the documentation site

Use Hugo under `docs/` for a new site. Preserve an existing generator that meets the same requirements. Provide a project-branded landing page, install commands and quick start, usage examples, an API reference, and changelog navigation. Add a live example when it helps explain the package. Use the destination project’s own logo, URLs and published or clearly labeled upcoming APIs. Make the library’s packaging independent of the docs generator.

Build to `public/` and serve a preview that reproduces the actual production base path. Use Hugo’s relative URLs and page permalinks for assets, sidebar entries, nested routes, in-page search results and data files. Check the home page, a nested page, examples, theme and branding assets, edit links and any web app manifest at that path.

### Navigation and code examples

Use native fragment links for the table of contents, search results, and heading permalinks. Generate heading IDs in one place and reuse them in all three. Keep the IDs stable when editing a page that already has inbound links. Offset fragment targets by the sticky header so a heading remains visible after navigation.

On wide layouts, keep the table of contents beside the article and let it scroll independently when it exceeds the viewport. On narrow layouts, place it above the article. Mark one current section with `aria-current="location"` as the reader scrolls. Scrolling should leave the URL and browser history untouched. The fragment changes when a reader follows a link. Show the heading’s `#` permalink on hover, keyboard focus, and touch layouts. Give the link a label that identifies its heading.

Keep the active link visible by scrolling only the table-of-contents panel. Test the last section and deep links near the bottom, where a heading may never reach the sticky-header offset. Sentinel coalesces section updates with `requestAnimationFrame` and rechecks on resize, hash navigation and page restoration. It uses the built library for observer-driven docs controls while native links still work independently. For feature demos that run the library, serve the staged build and verify the example in the browser.

The Sentinel splash keeps `Sentinel.js` as a semantic `h1`. Its heading partial suppresses the permalink for that title and gives the suffix its own spacing so it fits beside the title at narrow widths. The same project mark appears in the splash, navigation and favicon. Sentinel uses a black background for its OLED dark theme and retains the project accent. Its navigation icons have visible text or accessible names, including the theme and GitHub controls. Match these details to the destination project’s brand and test theme controls with the keyboard.

Use native smooth scrolling and a short same-origin page transition when the browser supports them and the user allows motion. Keep normal links and document navigation. Test forward and back, hash links opened directly, keyboard activation, and reduced motion. Verify that the visible heading and the active table-of-contents entry refer to the same section.

Name the language in each code fence. Use Hugo’s Chroma renderer and the complete stylesheets generated for the site’s themes. Plain text blocks should render as plain text. If the docs offer a copy button, test that it copies source text without token markup, line labels, or toolbar text.

| Setting | Behavior |
| --- | --- |
| Hugo `.TableOfContents` | Render links from the article headings. Sentinel includes levels 2 and 3. |
| Heading render hook | Reuse the generated heading ID for the permalink and search result. |
| `scroll-margin-block-start` | Offset a fragment target from the sticky header. Use the narrow-layout offset when the header is static. |
| `prefers-reduced-motion` | Enable smooth scrolling and cross-document transitions only for `no-preference`. |
| `markup.highlight.noClasses = false` | Emit Chroma token classes and load the generated stylesheets for the light and dark themes. |

For Sentinel, run these commands from the repository root when changing the code palettes.

```sh
hugo gen chromastyles --style=github > docs/static/assets/chroma-light.css
hugo gen chromastyles --style=github-dark > docs/static/assets/chroma-dark.css
```

Write instructions in terms of setup, input, behavior, and expected output. Use the project’s actual paths and commands. Avoid promotional claims and unsupported descriptions of speed or compatibility.

For a plugin reference, give each installer a section with its import and signature, the options users need, a working example, and the cleanup contract. Use callouts for behavior that affects adoption, such as an experimental API or ownership of observers, styles or in-flight work.

Sentinel’s dynamic-list recipe registers each mounted row and releases its watch on removal or reuse. LiveTargets offers a separate approach using `getKey(element)` to re-register the row when the renderer binds another record. Verify the static quick start and a realistic dynamic app flow with the public entry points, including teardown and row reuse where applicable. Sentinel’s browser suite also tests first-visible Waypoints against a scrollable guide panel, checking that `aria-current` updates in both directions and clears when no section qualifies. Record observed integration friction in the project tracker alongside the scenario and expected behavior.

### Search

| Docs search | Use when | Implementation |
| --- | --- | --- |
| **Foxin Search + Lunr** | Default for a new Hugo docs site with a small to moderate corpus and a site-owned search UI | Render a JSON home output such as `search.json` from Hugo content. Emit title, URL and content plus optional excerpts, headings with anchor IDs, tags and categories. Load Lunr and the compatible Foxin Search module. Connect the palette/input to that index URL. Keep accessible labels, keyboard navigation, loading/error states, and supported filters. Test a heading deep link. For a large index, measure transfer and initialization using raw JSON and a prebuilt index before choosing. |
| **Hawk + Pagefind** | The destination already uses Pagefind, wants Hawk’s built-in palette, or the user selects Hawk | Run Pagefind against rendered HTML after Hugo builds. Scope indexed content and previews to the article using `data-pagefind-body` and emit relevant meta/filter fields. Use the shipped Hawk entry and CSS. Resolve both the Pagefind module path and its result base URL under the same Pages prefix. Verify index files, filters, previews and a real result click. |

Use one search backend per site. Pin the search dependency and index tooling to compatible versions, or use in-repo sources when the site demonstrates that same library. On the built site, search for a known term, follow a result and its section anchor, and verify the index requests and keyboard flow. Preserve existing Playwright coverage. For screenshot suites, use the same pinned browser/image and fonts in local and CI runs, isolate test output, and wait for real focus and index readiness. Probe the preview URL with the production subpath and the correct server working directory.

If the docs expose release downloads, use published GitHub Releases as the upstream source. Paginate, exclude drafts and prereleases by default, preserve existing grouping, notes, checksums and browser-facing archive URLs, and let API failures surface instead of overwriting valid data with an empty list. Provide a link to GitHub Releases when there are no downloads. A main deployment that ran before the tag published can have stale data. Verify a refreshed production deployment when needed.

## 5. Wire GitHub Actions and hosted settings

Keep all existing meaningful gates, including coverage, size budgets, browser tests and failure artifacts where applicable. Use a locked install, pinned compatible tool and action versions, and full Git history where release notes need it.

| Event or job | Expected behavior |
| --- | --- |
| Pull request, development push, and manual validation | Lint, test, build and validate the package, release preparation and docs. Use read-only permissions by default. |
| Production-branch push | Run the same gates, configure the actual Pages base URL and upload the rendered artifact. Deploy with Actions after validation succeeds. |
| Valid release tag push | Validate the full tag and package version inside the job, build and verify the artifact, then publish registries and the GitHub release. Tag glob filters alone are insufficient. |
| Manual retry | Select the exact release tag and require an explicit publish input for a manual dispatch. Use the same checks and staged output. |

Gate write jobs on the intended repository and event. Give registry jobs `id-token: write` for OIDC, the GitHub release job `contents: write`, and the Pages job `pages: write` plus `id-token: write`. Serialize release and Pages writes so a newer run cannot interrupt an in-progress publication. Pass the same validated CI artifacts between jobs. Recheck checksums and the stage at the receiving end. Where coverage publishing already exists, connect Codecov to the GitHub repository with the applicable OIDC setup and preserve its required gating.

Foxin Search mapped GitLab lint/build to Actions validation, GitLab Generic Registry downloads to verified GitHub Release attachments, automatic/manual npm publishing to tag publishing and a dispatch retry, JSR publishing to the same validated stage, and release metadata/body generation to a separate preparation script and template. Map any additional jobs from the destination’s own pipeline.

Check the service settings alongside the code:

- Set GitHub Pages’ source to **GitHub Actions** and permit the production branch in the `github-pages` environment. If Jekyll reports Liquid errors on Hugo templates, check the Pages source. Keep required checks, tag rules and the `release` environment aligned with the new workflow. [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)
- For npm, match the package’s repository URL and configure the trusted publisher with the exact GitHub owner, repository, workflow filename including extension, and environment. Use a supported hosted runner and CLI. Enable direct publishing for a workflow that calls `npm publish`. Plan initial setup near the first authorized publish because unvalidated trust expires after two days under current npm rules. For a new package with no settings page, coordinate the [manual npm bootstrap](#manual-npm-bootstrap) with the scope owner. [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- For JSR, link the GitHub repo in package settings and grant the publish job OIDC. Set **Readme Source** to **Readme** if the short registry README should appear on Overview. Module JSDoc can take precedence even when the correct README was published. Check the rendered Overview or `readmeSource` via `https://api.jsr.io/scopes/<scope>/packages/<name>`. [JSR publishing](https://jsr.io/docs/publishing-packages#publishing-from-github-actions) · [JSR README settings](https://github.com/jsr-io/jsr/blob/main/frontend/docs/packages.md#documentation)

Verify current service requirements at implementation time. When a necessary setting is out of reach, report the exact repo, package, workflow or environment and the missing setting.

## 6. Prepare and ship the release

For a new npm-based repo using the layout above, the local rehearsal should be runnable from a clean checkout with the pinned Node and Hugo versions. Use the destination’s equivalent commands if it already has them. Exercise the tarball, isolated JSR validation, browser checks and resume behavior as applicable.

```sh
npm ci
npm run lint
npm test
npm run build
npm run release:prepare
npm run docs:build
```

1. **Choose one version.** Read published versions and the tag convention before choosing the candidate. Reconcile root npm and JSR manifests, both `package-lock.json` version fields (top level and `packages[""]`), any other supported lockfile, staged manifests, bundle headers, docs data and archive names. Read each registry’s actual name independently. Do this on the final prep output before tagging. Inspect the exact commit and run workflow lint (for example, `actionlint`) as well as the full project checks. Preserve compatibility and dist-tags for pre-releases.
2. **Validate actual consumer artifacts.** Pack from the intended package root. Compare `package/README.md` in the tarball byte-for-byte with `README-npm.md` for the staged layout, verify the allowlist and all advertised files, and install the tarball in a clean temporary consumer. Exercise public entry points, CLI and stylesheet imports where applicable. For JSR, include `README.md` in the publish list and run the pinned CLI’s dry run plus an isolated documentation/type check (Foxin Search runs `deno doc` on the staged entry). Verify JSR can resolve its real exported modules and declarations.
3. **Build release downloads once.** Keep every promised bundle/map and versioned ZIP and tar.gz, and include the npm tarball if offered. Preserve stable names and JSON schemas for existing consumers. Generate the actual GitHub attachment URLs and digests in link/checksum metadata, alongside the downloadable `release-notes.md` and `SHA256SUMS`. Checksum the metadata and notes without self-reference. Make artifacts reproducible across retries using locked tools, deterministic archive order/metadata and a commit-derived build timestamp such as `SOURCE_DATE_EPOCH`. Derive the asset list from the destination contract.
4. **Render the release body.** Preserve the previous release template and notes categories when migrating. Include the notes, short README overview if used, actual npm/JSR and versioned CDN links, browser/module examples and downloads. Generate notes using the repo’s established range and fallback. Foxin Search uses recent release-tag history (or its configured baseline), structured commit body sections and curated notes. Keep the tracked template separate from the generated body.
5. **Publish through the checked workflow when authorized.** Tag the verified commit on the intended branch. Publish the exact npm tarball and the validated JSR stage. For npm, publish only on a genuine version-not-found response. If the version exists, verify its integrity against the candidate before treating the run as successful. Fail on other registry errors or different bytes. Apply equivalent existing-version checks for JSR using the pinned CLI and registry verification. A partial run can be retried from the same tag with the same artifacts. An already-published version with different contents needs a new authorized version.
6. **Finish the GitHub release.** Create or resume the draft for the tag after registry validation and publication, using its release ID and returned upload URL. Compare uploaded asset names, states, sizes and digests with the expected files. Retry incomplete uploads safely and surface conflicting bytes. Publish the draft only after the required attachments pass verification. Test the draft and interrupted-upload flow against a mock before relying on it for the first release.
7. **Verify public output.** Check the Actions results and latest release marker, download the built archives and checksum metadata, and verify digests. Confirm the versioned npm and JSR README bytes and rendered summaries, applicable CDN assets and examples, and the live Pages site and search results at the actual project path. Check Downloads after the deployment that includes the newly published release.

### Manual npm bootstrap

Use this path for an authorized first npm publication when the package must exist before its trusted publisher can be configured. Select the intended release version and run the project’s applicable release checks first. In a staged project, the checkout manifest may be private or have a `prepublishOnly` guard. Build and pack the publishable stage, which has its own manifest and registry README.

Sentinel exposes `scripts/publish-npm-manual.mjs` through Bun. From the repository root, build, run `check:package` against the default stage, and save the versioned `.tgz` in `dist/`.

```sh
bun run release:npm
```

Before rehearsing, look up the exact package and version with `npm view <name>@<version> version dist.integrity --registry=https://registry.npmjs.org/`. npm can reject an existing version even during a publish dry run. If the version already exists, compare its integrity with the saved tarball and continue with hosted setup when they match. Use a new release version if the contents differ. [npm publish reference](https://docs.npmjs.com/cli/v11/commands/npm-publish/#examples)

Use the printed tarball path to rehearse the upload for an unpublished version. Substitute your release’s filename in this example.

```sh
npm publish ./dist/staticcanvas-sentinel-0.2.0.tgz --access public --registry=https://registry.npmjs.org/ --dry-run
```

Once the release is authorized, publish the reviewed archive.

```sh
npm publish ./dist/staticcanvas-sentinel-0.2.0.tgz --access public --registry=https://registry.npmjs.org/
```

With an active npm login for the package scope, `bun run release:npm --publish` builds and publishes in one command. It writes the archive before checking the login and uploads the exact bytes it packed. Use `--tag next` for a release intended for that dist-tag. The default is `latest`. Complete any npm authentication prompt in the terminal.

To use the helper in another staged JavaScript library, run it from that library’s repository root. It reads the build script, package name and version from the root manifest and uses its `packageManager` field or npm by default. Set `--package-manager` to override that choice. The default stage is `dist/<unscoped-package-name>/`. For a stage at `dist/` itself, put the output elsewhere.

```sh
node /path/to/sentinel/scripts/publish-npm-manual.mjs --package-dir dist --output-dir release-artifacts
```

The helper checks that the staged manifest is publishable and matches the checkout’s name and version. It runs the repository’s `check:package` script for the default stage if defined. For a custom stage, run the destination project’s package checks against that directory before using `--publish`. Verify the published version and its integrity against the saved tarball, then complete the trusted publisher setup for future CI releases.

## 7. Report completion with evidence

- List the changes, chosen search backend, target package/branch/tag identities, and an old-to-new CI and asset mapping if there was a prior pipeline.
- Give the checks run and their actual results. Include clean-install smoke tests, package and docs builds, production-subpath search, workflow validation, and registry dry runs where applicable.
- Link the commit, PR, Actions runs, release, registries and Pages deployment when available. Give exact outstanding hosted settings, permissions or publication steps and distinguish local verification from hosted results. A locally verified candidate can be handed off for release without claiming it is live.

## Working references

The destination can implement this guide without copying files from the reference repos. Use their code to check the details where applicable. The references are snapshots, so resolve versions and project-specific identities from the destination.

- **Foxin Search** shows the streamlined layout, stage and artifact flow, and a Hugo site that searches its own content using Lunr. The `v0.4.1-release` reference has 15 uploaded assets. GitHub’s two automated source archives are listed separately by the API. Read `package.json`, `jsr.jsonc`, `vite.config.js`, `docs/hugo.toml`, `docs/layouts/home.json`, `docs/layouts/partials/search.html`, and `docs/static/assets/search.js`. For the release flow, see `.github/workflows/ci.yml`, `.github/release-body-template.md`, `tools/prepare-release.mjs`, `tools/publish-github-release.mjs`, and `tests/release.test.mjs`. [Foxin Search reference tree](https://github.com/staticcanvas/foxinsearch/tree/58996a5) · [GitHub release](https://github.com/staticcanvas/foxinsearch/releases/tag/v0.4.1-release) · [Docs site](https://staticcanvas.github.io/foxinsearch/)
- **Hawk** shows Hugo with post-build Pagefind, the integrated palette, multi-entry builds, and fuller coverage/browser/release gates. Read `package.json`, `docs/layouts/_default/baseof.html`, `scripts/pagefind-index.mjs` and `.github/CI.md`; the staged README audit is also available. [Hawk reference tree](https://github.com/staticcanvas/hawk/tree/331992e) · [Staged README validation](https://github.com/staticcanvas/hawk/blob/60a26ce/scripts/check-package-readme.mjs)
- **Sentinel** shows a Bun-driven manual npm bootstrap, a docs site that runs its own library, accessible visibility-driven navigation, and static and dynamic browser examples. [CI guide](../.github/CI.md) · [Release helper](../scripts/publish-npm-manual.mjs) · [Docs navigation](../docs/static/assets/toc.mjs) · [Browser recipes](../docs/content/recipes.md) · [Development tracker](../devtracker.md)
- **Lume** shows GitHub Downloads metadata and hosted acceptance when migrating a repository with an existing release history. [Lume release](https://github.com/staticcanvas/lume/releases/tag/v0.38.0-release) · [Lume Downloads](https://staticcanvas.github.io/lume/downloads/)
