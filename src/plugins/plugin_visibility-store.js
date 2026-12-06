/**
 * Read visible elements as a cached, immutable snapshot.
 * @module
 */

/**
 * Read visible targets, subscribe to changes, and release the store.
 *
 * @typedef {object} VisibilityStore
 * @property {() => readonly Element[]} getSnapshot Current elements in entry order.
 * @property {(listener: () => void) => () => void} subscribe Listen for coalesced changes. Returns an unsubscribe function.
 * @property {() => void} stop Release watches and subscribers.
 */

/**
 * Create a subscribable snapshot of visible elements.
 * @typedef {(targets: import('../sentinel.js').Targets) => VisibilityStore} VisibilityStoreHelper
 */

/**
 * Install a helper that exposes visible targets as a subscribable snapshot.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {VisibilityStoreHelper}
 */
export function visibilityStore(observer) {
  return (targets) => {
    /** @type {Set<Element>} */
    const visible = new Set();
    /** @type {Set<() => void>} */
    const listeners = new Set();
    /** @type {readonly Element[] | undefined} */
    let snapshot;
    let active = true;
    let pending = false;
    const changed = () => {
      snapshot = undefined;
      if (pending || !listeners.size) return;
      pending = true;
      queueMicrotask(() => {
        pending = false;
        for (const listener of [...listeners]) {
          if (listeners.has(listener)) observer['_notify'](listener);
        }
      });
    };
    /** @param {Element} target */
    const remove = (target) => {
      if (visible.delete(target)) changed();
    };
    const release = observer.watch(targets, {
      independent: true,
      enter(target) {
        visible.add(target);
        changed();
      },
      leave: remove,
      reset: remove,
    });
    const unregister = observer['_onDisconnect'](stop);

    function stop() {
      active = false;
      listeners.clear();
      unregister();
      release();
    }

    return {
      getSnapshot: () => snapshot ??= Object.freeze([...visible]),
      subscribe(listener) {
        if (!active) return () => {};
        listeners.add(listener);
        return () => { listeners.delete(listener); };
      },
      stop,
    };
  };
}
