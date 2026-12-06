/** Optional, instance-scoped plugins for Sentinal. @module */
export { counterUp } from './plugin_analytics.js';
export { dwell } from './plugin_dwell.js';
export { scrollSync } from './plugin_scrollSync.js';
export { spotlight } from './plugin_spotlight.js';
export { stickyManager } from './plugin_sticky-manager.js';
export { waypoints } from './plugin_waypoints.js';

export { visibilityStore } from './plugin_visibility-store.js';

export { visibleTime } from './plugin_visible-time.js';

export { viewTask } from './plugin_view-task.js';

export { lazySources } from './plugin_lazy-sources.js';

export { hysteresis } from './plugin_hysteresis.js';

/** @typedef {import('./plugin_analytics.js').CountHelper} CountHelper */
/** @typedef {import('./plugin_hysteresis.js').HysteresisOptions} HysteresisOptions */
/** @typedef {import('./plugin_hysteresis.js').HysteresisHelper} HysteresisHelper */
/** @typedef {import('./plugin_lazy-sources.js').LazySourcesHelper} LazySourcesHelper */
/** @typedef {import('./plugin_view-task.js').ViewTaskOptions} ViewTaskOptions */
/** @typedef {import('./plugin_view-task.js').ViewTaskHelper} ViewTaskHelper */
/** @typedef {import('./plugin_visible-time.js').VisibleTimeTracker} VisibleTimeTracker */
/** @typedef {import('./plugin_visible-time.js').VisibleTimeHelper} VisibleTimeHelper */
/** @typedef {import('./plugin_visibility-store.js').VisibilityStore} VisibilityStore */
/** @typedef {import('./plugin_visibility-store.js').VisibilityStoreHelper} VisibilityStoreHelper */
/** @typedef {import('./plugin_dwell.js').DwellHelper} DwellHelper */
/** @typedef {import('./plugin_dwell.js').DwellOptions} DwellOptions */
/** @typedef {import('./plugin_scrollSync.js').ScrollSyncOptions} ScrollSyncOptions */
/** @typedef {import('./plugin_scrollSync.js').ScrollSyncHelper} ScrollSyncHelper */
/** @typedef {import('./plugin_spotlight.js').SpotlightOptions} SpotlightOptions */
/** @typedef {import('./plugin_spotlight.js').SpotlightHelper} SpotlightHelper */
/** @typedef {import('./plugin_sticky-manager.js').StickyOptions} StickyOptions */
/** @typedef {import('./plugin_sticky-manager.js').StickyHelper} StickyHelper */
/** @typedef {import('./plugin_waypoints.js').WaypointOptions} WaypointOptions */
/** @typedef {import('./plugin_waypoints.js').WaypointHelper} WaypointHelper */
