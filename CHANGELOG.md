# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

<!-- rivet:changelog:start -->

### Changed

- Complete module and export documentation. ([5f9bc2c](https://github.com/staticcanvas/sentinel/commit/5f9bc2c7575c4fcc713b1ba4efb78a2e0fbf7ab5) — @sgkens)
- Update readme.md. ([30f5cd1](https://github.com/staticcanvas/sentinel/commit/30f5cd1a705e422e61e198019e75798223932c9b) — @sgkens)
- Update release. ([764dab2](https://github.com/staticcanvas/sentinel/commit/764dab20a073d11e9999d0725b8d4060b9d1789b) — @sgkens)
- Update changelog with v0.3.0 changes. ([06891d0](https://github.com/staticcanvas/sentinel/commit/06891d01a6029b5c934107e22cec62ac86f9131c) — @sgkens)

### Fixed

- Harden visibility and teardown lifecycles. ([7c594eb](https://github.com/staticcanvas/sentinel/commit/7c594ebc2e77df9716ed857ad76bfd0f2580bc14) — @sgkens)
- Verify generated changelog navigation. ([7f07081](https://github.com/staticcanvas/sentinel/commit/7f0708104ec484ae9715556cb1b3011db4add6e0) — @sgkens)

<!-- rivet:changelog:end -->

## [0.3.0-release]

> 2026-12-07

### Added

- Add optional Sentinel diagnostics. ([7982f45](https://github.com/staticcanvas/sentinel/commit/7982f458e9bc5b5aa23e5e0068f36de89d6c6069) — @sgkens)
- Reobserve recycled rows when their record key changes. ([2ba25d2](https://github.com/staticcanvas/sentinel/commit/2ba25d2442ee1ae4c23b9066271da96c2cfc3759) — @sgkens)
- Support first-visible document navigation. ([28d9a43](https://github.com/staticcanvas/sentinel/commit/28d9a439ae3812d3ae400fdb545724fe6f2f3347) — @sgkens)
- Add the Sentinal viewport mark. ([d97672f](https://github.com/staticcanvas/sentinel/commit/d97672f34ea161aae155b845db3aca74739ed9d9) — @sgkens)
- Add navigation icons and improve plugin reference layout. ([e22f1dc](https://github.com/staticcanvas/sentinel/commit/e22f1dcfafbe3459dd78f1a867f99609672d17ef) — @sgkens)
- Add ActiveItem. ([53cda35](https://github.com/staticcanvas/sentinel/commit/53cda351c670eb1d3316db393c80c7ee9d940d5e) — @sgkens)
- Add ExposureBatch. ([a697f52](https://github.com/staticcanvas/sentinel/commit/a697f525de4ade56abc67360d6b8351ab7ea217e) — @sgkens)
- Add ViewBudget. ([7fee5d3](https://github.com/staticcanvas/sentinel/commit/7fee5d374dc27fc1003591c3d0190b6c29b149d7) — @sgkens)
- Add PauseAnimations. ([cbe81c1](https://github.com/staticcanvas/sentinel/commit/cbe81c1df06b3a2f0adde60ebeff0ccde2317cc9) — @sgkens)
- Add LiveTargets. ([5329a5c](https://github.com/staticcanvas/sentinel/commit/5329a5c1b016fd496fc334a544ed2c05c78cd915) — @sgkens)
- Add Hysteresis. ([7b9ca35](https://github.com/staticcanvas/sentinel/commit/7b9ca3537cb67ccd950323e3935d9cf23ac14b5a) — @sgkens)
- Add LazySources. ([b1981f9](https://github.com/staticcanvas/sentinel/commit/b1981f91a7f1da1469967ebab1609f35d2932ee5) — @sgkens)
- Add ViewTask. ([65ba8fb](https://github.com/staticcanvas/sentinel/commit/65ba8fbe998c97846e9fa5d492b58f2a58591590) — @sgkens)
- Add VisibleTime. ([d1044e7](https://github.com/staticcanvas/sentinel/commit/d1044e7e83851216ae892ff3006e1b21a1f74a0c) — @sgkens)
- Add VisibilityStore. ([215be57](https://github.com/staticcanvas/sentinel/commit/215be570986bdec007e4c09195df9b3e29444e24) — @sgkens)
- Streamline overlapping watches and expose scroll margin. ([93527f4](https://github.com/staticcanvas/sentinel/commit/93527f49a333d7310492569376e29e6d131a96d9) — @sgkens)
- Add section navigation and complete code highlighting. ([59ae45b](https://github.com/staticcanvas/sentinel/commit/59ae45b01908e9de45aacc287472248c7a7a1566) — @sgkens)
- Refresh the Hugo site and adopt Bun tooling. ([9b6f7b1](https://github.com/staticcanvas/sentinel/commit/9b6f7b111509478f9c97d939c2d7860f3e88b5e1) — @sgkens)
- Add dwell and experimental feed helpers. ([18e5b8d](https://github.com/staticcanvas/sentinel/commit/18e5b8d5c3bfcecf19d33511882e41745f828b3f) — @sgkens)
- Support independent watches and scoped cleanup. ([5df5f01](https://github.com/staticcanvas/sentinel/commit/5df5f0132808f63ce962a7d6df387126b4365795) — @sgkens)

### Changed

- Bump Sentinel to 0.3.0. ([23e4f18](https://github.com/staticcanvas/sentinel/commit/23e4f187b74b8c6238536010dc7e6dd7fd628ceb) — @sgkens)
- Record Logcad support for 0.3.0. ([09e7c74](https://github.com/staticcanvas/sentinel/commit/09e7c74004cb85b3462ed58ce352477b77c4c26e) — @sgkens)
- Update version metadata. ([2dedc6a](https://github.com/staticcanvas/sentinel/commit/2dedc6a7644b1a91db4f33c84b7ec8a32e5ff5ff) — @sgkens)
- Expose npm release through bun run. ([4a9a373](https://github.com/staticcanvas/sentinel/commit/4a9a3730b435da9cb328e27d5a7d45bcae0a58f8) — @sgkens)
- Add reusable manual npm release script. ([fdbf703](https://github.com/staticcanvas/sentinel/commit/fdbf703ea02bfe0695c9093aa5b3b66991a9fd7c) — @sgkens)
- Separate the splash title suffix. ([69af038](https://github.com/staticcanvas/sentinel/commit/69af038060cea294712175cb5ee9629b084f02ef) — @sgkens)
- Keep the splash title on one line. ([d5d64f7](https://github.com/staticcanvas/sentinel/commit/d5d64f7f1564c1a3ca13ca22e2f21a12b3ae5f4d) — @sgkens)
- Add the splash suffix and OLED dark palette. ([38843ac](https://github.com/staticcanvas/sentinel/commit/38843ac18c24ffe9a8e7fae448f4ea3890f4da65) — @sgkens)
- Describe Sentinal for repository and package readers. ([b40f570](https://github.com/staticcanvas/sentinel/commit/b40f57062db0ea219e8495e509b7bd963170f243) — @sgkens)
- Explain visibility observation and cleanup. ([0c98331](https://github.com/staticcanvas/sentinel/commit/0c9833139376a0ba3340f980ee56c021faf165f1) — @sgkens)
- Updated gitignore and remove context-source folder. ([834542c](https://github.com/staticcanvas/sentinel/commit/834542c5e9f5aa1792811c87ee6f35be9c10cead) — @sgkens)
- Context-source. ([d6db1af](https://github.com/staticcanvas/sentinel/commit/d6db1af67a8d37138c884150293cc93058320af5) — @sgkens)
- Describe helper options and cleanup. ([ef04b5b](https://github.com/staticcanvas/sentinel/commit/ef04b5bfdc05cd56d42a85c6d34b337e757daaf4) — @sgkens)

### Fixed

- Restore browser setup and verify registry retries. ([eb34b23](https://github.com/staticcanvas/sentinel/commit/eb34b23a9038e14653e2a84e2dc0836b2390f645) — @sgkens)
- Enable playground controls after initialization. ([0021d8f](https://github.com/staticcanvas/sentinel/commit/0021d8f30923c0a353f97821db72697f6dfa0281) — @sgkens)
- Standardize the Sentinel spelling across code and distribution. ([0cd7cc8](https://github.com/staticcanvas/sentinel/commit/0cd7cc838d01af2a5a0afaac2157e1e61e70b19c) — @sgkens)
- Omit the splash title permalink. ([202ed61](https://github.com/staticcanvas/sentinel/commit/202ed61e438696b279d765396b59eed61986c956) — @sgkens)
- Harden lifecycle and verify the toolkit across browsers. ([5d95e9f](https://github.com/staticcanvas/sentinel/commit/5d95e9f159a284f301c459c23df69f89596359fa) — @sgkens)
- Unify watch teardown and correct plugin lifecycles. ([24ddfac](https://github.com/staticcanvas/sentinel/commit/24ddfac165035484f31ead2a43dbce5b4830bd5e) — @sgkens)

## [0.1.0-snapshot]

> 2026-12-04

### Added

- Return typed helpers from instance installers. ([9f2db98](https://github.com/staticcanvas/sentinel/commit/9f2db9806f544ce3dcbcfcc7a3839c68a6750e97) — @sgkens)
- Add Sentinal distribution, docs, and release CI. ([0020f4b](https://github.com/staticcanvas/sentinel/commit/0020f4bff815ea79de5af2d46661b0127d2f4ebc) — @sgkens)
- Harden Sentinal observation and plugin lifecycles. ([28aa4da](https://github.com/staticcanvas/sentinel/commit/28aa4da8dc268dccc56331d0b744ad332e6199bb) — @sgkens)

### Changed

- Capture migration notes and draft docs and plugins. ([203ba59](https://github.com/staticcanvas/sentinel/commit/203ba59fa340cc2f584d4237d84893e8fa04a6f2) — @sgkens)
- Initial commit. ([3a28206](https://github.com/staticcanvas/sentinel/commit/3a28206d97d565420f140eac22e6b8365efa4d75) — Garvey Snow)

### Fixed

- Verify Sentinal archives before publishing. ([795a87f](https://github.com/staticcanvas/sentinel/commit/795a87f4398aa85809e5000edf7a2f219276f872) — @sgkens)
