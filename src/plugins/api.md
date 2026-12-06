# Sentinal plugin API

This directory contains the plugin implementations. The public guides document signatures, defaults, examples, and cleanup. Use the [stable plugin guide](../../docs/content/plugins.md) and the [experimental plugin guide](../../docs/content/extra-plugins.md) as the reference.

Install a plugin with `sentinal.plugin(installer)` and call the returned helper to register targets. The [core API](../../docs/content/api.md) explains default and independent watch ownership. When maintaining an installer, check its JSDoc alongside the corresponding guide.

| Earlier proposal | Current API |
| --- | --- |
| Counter animation | Use `counterUp` with a finite `data-target` value. |
| Visibility-driven CSS progress | Use `scrollSync` to set a CSS custom property from the latest sampled intersection ratio. |
| Exposure logging | Use `dwell` for continuous foreground exposure or the experimental `exposureBatch` helper for first-entry batches. Application code owns delivery. |
| Themed reveals | Apply CSS animation classes with `reveal()` or `watch()`. |
| Continuous parallax | Use a scroll-driven animation or a separate scroll calculation for continuous position. Intersection thresholds can start or stop the effect. |
