/**
 * Select an item from the most recent intersection samples.
 * @module
 */

/**
 * Read the selected item and stop tracking it.
 *
 * @typedef {object} ActiveItemController
 * @property {() => Element | null} getActive Most recently selected item.
 * @property {() => void} stop Release the watches and notify when an active selection clears.
 */

/**
 * Select a target using the latest reported intersection ratios.
 * @typedef {(targets: import('../sentinel.js').Targets, onChange: (current: Element | null, previous: Element | null) => void) => ActiveItemController} ActiveItemHelper
 */

/**
 * Install a helper that selects an item from the latest reported ratios.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {ActiveItemHelper}
 */
export function activeItem(observer) {
  return (targets, onChange) => {
    if (typeof onChange !== 'function') throw new TypeError('ActiveItem requires an onChange callback.');
    /** @type {Map<Element, number>} */
    const ratios = new Map();
    /** @type {Element | null} */
    let active = null;
    let stopped = false;
    let pending = false;

    function schedule() {
      if (pending || stopped) return;
      pending = true;
      queueMicrotask(() => {
        pending = false;
        if (stopped) return;
        let next = active && ratios.has(active) ? active : null;
        let highest = next ? (ratios.get(next) ?? -1) : -1;
        for (const [target, ratio] of ratios) {
          if (ratio <= highest) continue;
          next = target;
          highest = ratio;
        }
        if (next === active) return;
        const previous = active;
        active = next;
        observer['_notify'](() => onChange(next, previous));
      });
    }

    /** @param {Element} target */
    const remove = (target) => {
      if (ratios.delete(target)) schedule();
    };
    const release = observer.watch(targets, {
      independent: true,
      progress(target, ratio, entry) {
        if (!entry.isIntersecting || ratio < observer.observer.thresholds[0]) {
          remove(target);
        } else if (ratios.get(target) !== ratio) {
          ratios.set(target, ratio);
          schedule();
        }
      },
      reset: remove,
    });
    const unregister = observer['_onDisconnect'](stop);

    function stop() {
      if (stopped) return;
      stopped = true;
      unregister();
      release();
      ratios.clear();
      const previous = active;
      active = null;
      if (previous) observer['_notify'](() => onChange(null, previous));
    }
    return { getActive: () => active, stop };
  };
}
