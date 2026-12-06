/** Opt-in Sentinal installers whose APIs may evolve before promotion. @module */
export { loadMore } from './plugin_load-more.js';
export { pauseMedia } from './plugin_pause-media.js';

export { liveTargets } from './plugin_live-targets.js';

export { pauseAnimations } from './plugin_pause-animations.js';

export { viewBudget } from './plugin_view-budget.js';

export { exposureBatch } from './plugin_exposure-batch.js';

export { activeItem } from './plugin_active-item.js';

/** @typedef {import('./plugin_load-more.js').LoadMoreController} LoadMoreController */
/** @typedef {import('./plugin_active-item.js').ActiveItemController} ActiveItemController */
/** @typedef {import('./plugin_active-item.js').ActiveItemHelper} ActiveItemHelper */
/** @typedef {import('./plugin_exposure-batch.js').ExposureBatchOptions} ExposureBatchOptions */
/** @typedef {import('./plugin_exposure-batch.js').ExposureBatchController} ExposureBatchController */
/** @typedef {import('./plugin_exposure-batch.js').ExposureBatchHelper} ExposureBatchHelper */
/** @typedef {import('./plugin_view-budget.js').ViewBudgetOptions} ViewBudgetOptions */
/** @typedef {import('./plugin_view-budget.js').ViewBudgetHelper} ViewBudgetHelper */
/** @typedef {import('./plugin_pause-animations.js').PauseAnimationsOptions} PauseAnimationsOptions */
/** @typedef {import('./plugin_pause-animations.js').PauseAnimationsHelper} PauseAnimationsHelper */
/** @typedef {import('./plugin_live-targets.js').LiveTargetsOptions} LiveTargetsOptions */
/** @typedef {import('./plugin_live-targets.js').LiveTargetsHelper} LiveTargetsHelper */
/** @typedef {import('./plugin_load-more.js').LoadMoreHelper} LoadMoreHelper */
/** @typedef {import('./plugin_load-more.js').LoadMoreOptions} LoadMoreOptions */
/** @typedef {import('./plugin_pause-media.js').PauseMediaHelper} PauseMediaHelper */
/** @typedef {import('./plugin_pause-media.js').PauseMediaOptions} PauseMediaOptions */
