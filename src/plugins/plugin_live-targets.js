/**
 * Reconcile watches with a live selector inside a subtree.
 * @module
 */

/**
 * Stop all registrations from one watch call, or one target owned by it.
 * @typedef {import('../sentinel.js').WatchCleanup} WatchCleanup
 */
/**
 * Identify the record currently bound to a reused DOM element.
 * @typedef {string | number | null | undefined} RecordKey
 */
/**
 * Configure watches and record identity for the live selector.
 *
 * @typedef {import('../sentinel.js').WatchOptions & {
 *   getKey?: (element: Element) => RecordKey,
 *   attributeFilter?: readonly string[]
 * }} LiveTargetsOptions
 */
/**
 * Track which descendants match a selector as the subtree changes.
 * @typedef {(root: ParentNode & Node, selector: string, options?: LiveTargetsOptions) => () => void} LiveTargetsHelper
 */

/**
 * Install a helper that reconciles watches with DOM changes.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {LiveTargetsHelper}
 */
export function liveTargets(observer) {
  return (root, selector, { getKey, attributeFilter, ...options } = {}) => {
    /** @type {Map<Element, { key: RecordKey, release: WatchCleanup }>} */
    const watching = new Map();
    let active = true;

    function readMatches() {
      return new Map(Array.from(root.querySelectorAll(selector), (element) => [element, getKey?.(element)]));
    }

    /** @param {Map<Element, RecordKey>} matches */
    function reconcile(matches) {
      if (!active) return;
      for (const [element, { key, release }] of watching) {
        if (matches.has(element) && Object.is(key, matches.get(element))) continue;
        watching.delete(element);
        release.unwatch(element);
        if (!active) return;
      }
      const added = [...matches.keys()].filter((element) => !watching.has(element));
      if (!added.length) return;
      const release = observer.watch(added, { ...options, independent: true });
      for (const element of added) watching.set(element, { key: matches.get(element), release });
    }

    const initial = readMatches();
    const mutations = new MutationObserver(() => {
      if (active) reconcile(readMatches());
    });
    mutations.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: attributeFilter === undefined ? undefined : [...attributeFilter],
    });
    const unregister = observer['_onDisconnect'](stop);
    try {
      reconcile(initial);
    } catch (error) {
      stop();
      throw error;
    }

    function stop() {
      if (!active) return;
      active = false;
      unregister();
      mutations.disconnect();
      for (const [element, { release }] of watching) release.unwatch(element);
      watching.clear();
    }
    return stop;
  };
}
