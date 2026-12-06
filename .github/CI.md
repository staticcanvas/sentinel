# Sentinel CI and releases

Sentinel uses the GitHub Actions release flow shared by Hawk and Logcad. Pull requests and branch pushes run lint, strict JavaScript type checks, unit tests, Playwright against the Hugo docs, and package validation. Only release-tag pushes run coverage upload and publishing. Only successful pushes to `main` deploy GitHub Pages.

## Migration from GitLab

The GitLab `main` and the original GitHub `main` both pointed to `3a28206`, which contains the default GitLab README. The GitLab branch and tag inventory and the imported Git history contain no CI configuration or release tags. The table records the GitHub implementation for the starter repository.

| Area | GitLab starting point | GitHub implementation |
| --- | --- | --- |
| Reviews and validation | Default README links for merge requests and CI setup | Actions checks for lint, strict types, unit coverage, browser tests, release builds, and package validation on pull requests and active branch pushes |
| Build and packaging | No tracked build, registry manifest, or pipeline | Vite stages `@staticcanvas/sentinel` under `dist/sentinel`; checks verify the package tarball, JSR documentation and publish dry run, versioned bundles, and source maps |
| Releases and coverage upload | No tags, pipeline, or release description in the imported history | `v<version>-release` gates Codecov OIDC, npm and JSR publishing, and 16 GitHub release attachments. The release body includes commit notes and the registry README |
| Documentation | No tracked GitLab Pages build | Main-only Actions deployment of Hugo with Foxin Search and Lunr, with downloads generated from GitHub Releases |

Active repository, package, and docs links target GitHub. The legacy Rivet provider block remains for configuration compatibility. The package checker matches old GitLab links so release preparation fails if they return.

## Verify locally

Use the Bun version in `package.json`, Hugo 0.156.0 or later, `zip`, `unzip`, and `tar`. CI pins Hugo Extended 0.169.0. Install the pinned browser with `bun --bun playwright install chromium`. Use the Node version in `.nvmrc` for unit tests, branch coverage, and package consumer checks.

```sh
bun install --frozen-lockfile
bun run lint
bun run check:types
bun run test:coverage
bun run test:e2e
bun run build
bun run build:archives
bun run validate:release
bun run check:package
bun run check:jsr
bun run release:preview
(cd dist/release-preview && sha256sum -c SHA256SUMS)
```

The browser suite serves the generated docs under `/sentinel/`. Hugo generates `search.json` with page URLs and heading anchors relative to the configured base URL. The docs build bundles the pinned Foxin Search and Lunr packages locally. The palette loads them on demand. Browser failures upload a Playwright report, screenshots, and traces. The coverage job submits LCOV to Codecov using GitHub OIDC.

`check:jsr` reads Deno’s generated documentation from the staged package and requires a module description and documented exports for every JSR entry point. The declaration build preserves the source module comment on files referenced by `@ts-self-types`.

With actionlint 1.7.12, run `actionlint -ignore 'unexpected key "queue" for "concurrency" section'`. GitHub Actions supports `queue: max` for queued releases. [GitHub Actions concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)

## Prepare a release

Update `package.json` and `jsr.jsonc` to the same version. Run `bun install` when dependencies change and commit the resulting `bun.lock`. During Rivet preparation, use `-SkipReadmeMetadata` to preserve the hand-maintained GitHub README header.

Run the local checks before creating the matching `v<version>-release` tag. The validator checks the ZIP and tar.gz entries and compares their bytes with the staged bundles and source maps. The workflow packs `dist/sentinel/` for npm, publishes the stage to JSR, and attaches the built bundles, source maps, archives, commit notes, and SHA-256 metadata to the GitHub release. On reruns, the npm step checks the published tarball integrity and the JSR step checks the published file list and checksums before skipping an existing version.

## Publish npm manually

For a first publication, run this command at the repository root. It runs the build, validates the staged package, runs `check:package` if the repository defines it, and writes an npm tarball to `dist/`.

```sh
bun run release:npm
```

To build and publish in one command, sign in to npm and pass `--publish`. The script checks the login and publishes the packed tarball to the public npm registry. It accepts a dist-tag with `--tag` and uses `latest` by default.

```sh
bun run release:npm --publish
```

The script can also run from another repository's root. It uses that repository's `build` script and `packageManager` field, or npm by default. The default staging directory is `dist/<unscoped-package-name>/`. Use `--package-dir` for a different build layout. The helper calls the repository's `check:package` script for the default staging directory. If the build stages the package in `dist/` itself, set `--output-dir` to a directory outside it.

```sh
node /path/to/sentinel/scripts/publish-npm-manual.mjs --package-dir build/package
```

## Hosted configuration

- In GitHub Pages, choose **GitHub Actions** as the deployment source for `staticcanvas/sentinel`. The workflow publishes Hugo output at `https://staticcanvas.github.io/sentinel/` after a successful main run.
- Configure the `release` environment to allow the intended release tags and retain the repository's deployment protection policy.
- In Codecov, activate `staticcanvas/sentinel`. Release-tag coverage uses OIDC.
- For npm, create the first authorized package publication if the package is absent. Configure the trusted publisher for `staticcanvas/sentinel`, workflow `ci.yml`, environment `release`, with direct publishing enabled. The release job uses the npm CLI for OIDC and provenance. [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
- In JSR, create the package, link `staticcanvas/sentinel`, and set **Readme Source** to **Readme**. [JSR publishing](https://jsr.io/docs/publishing-packages)
