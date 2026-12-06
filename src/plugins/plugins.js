/**
 * Optional, instance-scoped plugins for Sentinel.
 * @module
 */
export { counterUp } from './plugin_analytics.js';
export { dwell } from './plugin_dwell.js';
export { hysteresis } from './plugin_hysteresis.js';
export { lazySources } from './plugin_lazy-sources.js';
export { scrollSync } from './plugin_scrollSync.js';
export { spotlight } from './plugin_spotlight.js';
export { stickyManager } from './plugin_sticky-manager.js';
export { viewTask } from './plugin_view-task.js';
export { visibilityStore } from './plugin_visibility-store.js';
export { visibleTime } from './plugin_visible-time.js';
export { waypoints } from './plugin_waypoints.js';

/**
 * Animate counters on their first qualifying entry and return cleanup.
 * @typedef {import('./plugin_analytics.js').CountHelper} CountHelper
 */
/**
 * Track a continuous foreground visibility interval for each target.
 * @typedef {import('./plugin_dwell.js').DwellHelper} DwellHelper
 */
/**
 * Set the required interval and the callback fired when it completes.
 * @typedef {import('./plugin_dwell.js').DwellOptions} DwellOptions
 */
/**
 * Watch targets using distinct entry and exit ratios.
 * @typedef {import('./plugin_hysteresis.js').HysteresisHelper} HysteresisHelper
 */
/**
 * Define the ratio gap and transition callbacks.
 * @typedef {import('./plugin_hysteresis.js').HysteresisOptions} HysteresisOptions
 */
/**
 * Apply deferred image and picture attributes on first entry.
 * @typedef {import('./plugin_lazy-sources.js').LazySourcesHelper} LazySourcesHelper
 */
/**
 * Connect sampled intersection ratios to a shared output element.
 * @typedef {import('./plugin_scrollSync.js').ScrollSyncHelper} ScrollSyncHelper
 */
/**
 * Choose the output element and how native ratio samples update it.
 * @typedef {import('./plugin_scrollSync.js').ScrollSyncOptions} ScrollSyncOptions
 */
/**
 * Dim out-of-view targets while a member of the group is visible.
 * @typedef {import('./plugin_spotlight.js').SpotlightHelper} SpotlightHelper
 */
/**
 * Configure opacity for targets outside the observation threshold.
 * @typedef {import('./plugin_spotlight.js').SpotlightOptions} SpotlightOptions
 */
/**
 * Apply visibility-driven styling to a sticky element.
 * @typedef {import('./plugin_sticky-manager.js').StickyHelper} StickyHelper
 */
/**
 * Configure the transform and shadow applied on entry.
 * @typedef {import('./plugin_sticky-manager.js').StickyOptions} StickyOptions
 */
/**
 * Start abortable work for each visible interval.
 * @typedef {import('./plugin_view-task.js').ViewTaskHelper} ViewTaskHelper
 */
/**
 * Choose the work to run and how to handle failures.
 * @typedef {import('./plugin_view-task.js').ViewTaskOptions} ViewTaskOptions
 */
/**
 * Create a subscribable snapshot of visible elements.
 * @typedef {import('./plugin_visibility-store.js').VisibilityStoreHelper} VisibilityStoreHelper
 */
/**
 * Read visible targets, subscribe to changes, and release the store.
 * @typedef {import('./plugin_visibility-store.js').VisibilityStore} VisibilityStore
 */
/**
 * Measure each target’s cumulative foreground visibility.
 * @typedef {import('./plugin_visible-time.js').VisibleTimeHelper} VisibleTimeHelper
 */
/**
 * Read measured time for each target and stop collecting samples.
 * @typedef {import('./plugin_visible-time.js').VisibleTimeTracker} VisibleTimeTracker
 */
/**
 * Link observed sections to their navigation links and return cleanup.
 * @typedef {import('./plugin_waypoints.js').WaypointHelper} WaypointHelper
 */
/**
 * Configure navigation scope, selection mode, and current-link attributes.
 * @typedef {import('./plugin_waypoints.js').WaypointOptions} WaypointOptions
 */
