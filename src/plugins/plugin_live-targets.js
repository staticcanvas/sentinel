/** Reconcile watches with a live selector inside a subtree. @module */

/** @typedef {import('../sentinel.js').WatchOptions} LiveTargetsOptions */
/** @typedef {(root: ParentNode & Node, selector: string, options?: LiveTargetsOptions) => () => void} LiveTargetsHelper */

/** @param {import('../sentinel.js').Sentinel} observer @returns {LiveTargetsHelper} */
export function liveTargets(observer) {
  return (root, selector, options = {}) => {
    /** @type {Map<Element, import('../sentinel.js').WatchCleanup>} */
    const watching = new Map();
    let active = true;

    /** @param {Set<Element>} matches */
    function reconcile(matches) {
      for (const [element, release] of watching) {
        if (matches.has(element)) continue;
        watching.delete(element);
        release.unwatch(element);
        if (!active) return;
      }
      const added = [...matches].filter((element) => !watching.has(element));
      if (!added.length) return;
      const release = observer.watch(added, { ...options, independent: true });
      for (const element of added) watching.set(element, release);
    }

    const initial = new Set(root.querySelectorAll(selector));
    const mutations = new MutationObserver(() => {
      if (active) reconcile(new Set(root.querySelectorAll(selector)));
    });
    mutations.observe(root, { childList: true, subtree: true, attributes: true });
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
      for (const [element, release] of watching) release.unwatch(element);
      watching.clear();
    }
    return stop;
  };
}
