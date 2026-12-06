/** Opt-in Sentinal installers whose APIs may evolve before promotion. @module */
export { loadMore } from './plugin_load-more.js';
export { pauseMedia } from './plugin_pause-media.js';

export { liveTargets } from './plugin_live-targets.js';

/** @typedef {import('./plugin_load-more.js').LoadMoreController} LoadMoreController */
/** @typedef {import('./plugin_live-targets.js').LiveTargetsOptions} LiveTargetsOptions */
/** @typedef {import('./plugin_live-targets.js').LiveTargetsHelper} LiveTargetsHelper */
/** @typedef {import('./plugin_load-more.js').LoadMoreHelper} LoadMoreHelper */
/** @typedef {import('./plugin_load-more.js').LoadMoreOptions} LoadMoreOptions */
/** @typedef {import('./plugin_pause-media.js').PauseMediaHelper} PauseMediaHelper */
/** @typedef {import('./plugin_pause-media.js').PauseMediaOptions} PauseMediaOptions */
