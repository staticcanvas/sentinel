/**
 * Opt-in Sentinel installers whose APIs may evolve before promotion.
 * @module
 */
export { activeItem } from './plugin_active-item.js';
export { exposureBatch } from './plugin_exposure-batch.js';
export { liveTargets } from './plugin_live-targets.js';
export { loadMore } from './plugin_load-more.js';
export { pauseAnimations } from './plugin_pause-animations.js';
export { pauseMedia } from './plugin_pause-media.js';
export { viewBudget } from './plugin_view-budget.js';

/**
 * Read the selected item and stop tracking it.
 * @typedef {import('./plugin_active-item.js').ActiveItemController} ActiveItemController
 */
/**
 * Select a target using the latest reported intersection ratios.
 * @typedef {import('./plugin_active-item.js').ActiveItemHelper} ActiveItemHelper
 */
/**
 * Flush or discard scheduled exposure entries.
 * @typedef {import('./plugin_exposure-batch.js').ExposureBatchController} ExposureBatchController
 */
/**
 * Collect first entries and deliver them in bounded batches.
 * @typedef {import('./plugin_exposure-batch.js').ExposureBatchHelper} ExposureBatchHelper
 */
/**
 * Set the callback, maximum batch size, and delay.
 * @typedef {import('./plugin_exposure-batch.js').ExposureBatchOptions} ExposureBatchOptions
 */
/**
 * Track which descendants match a selector as the subtree changes.
 * @typedef {import('./plugin_live-targets.js').LiveTargetsHelper} LiveTargetsHelper
 */
/**
 * Configure watches and record identity for the live selector.
 * @typedef {import('./plugin_live-targets.js').LiveTargetsOptions} LiveTargetsOptions
 */
/**
 * Load the next page manually or stop automatic pagination.
 * @typedef {import('./plugin_load-more.js').LoadMoreController} LoadMoreController
 */
/**
 * Register a pagination marker and return its controller.
 * @typedef {import('./plugin_load-more.js').LoadMoreHelper} LoadMoreHelper
 */
/**
 * Provide the page loader and error handling for a feed.
 * @typedef {import('./plugin_load-more.js').LoadMoreOptions} LoadMoreOptions
 */
/**
 * Pause managed animations outside the observation area.
 * @typedef {import('./plugin_pause-animations.js').PauseAnimationsHelper} PauseAnimationsHelper
 */
/**
 * Select the animations to manage on each target.
 * @typedef {import('./plugin_pause-animations.js').PauseAnimationsOptions} PauseAnimationsOptions
 */
/**
 * Pause inline video outside the threshold and release its listeners on cleanup.
 * @typedef {import('./plugin_pause-media.js').PauseMediaHelper} PauseMediaHelper
 */
/**
 * Choose how inline video responds to page visibility.
 * @typedef {import('./plugin_pause-media.js').PauseMediaOptions} PauseMediaOptions
 */
/**
 * Share a fixed number of active slots among visible targets.
 * @typedef {import('./plugin_view-budget.js').ViewBudgetHelper} ViewBudgetHelper
 */
/**
 * Set the slot limit, abortable work, and error handler.
 * @typedef {import('./plugin_view-budget.js').ViewBudgetOptions} ViewBudgetOptions
 */
