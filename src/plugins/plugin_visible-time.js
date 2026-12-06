/**
 * Accumulate foreground visibility across multiple visits.
 * @module
 */

/**
 * Read measured time for each target and stop collecting samples.
 *
 * @typedef {object} VisibleTimeTracker
 * @property {(target: Element) => number} getMilliseconds Elapsed foreground time, including any open interval.
 * @property {() => void} stop End measurement and retain elapsed time for targets still held by the caller.
 */

/**
 * Measure each target’s cumulative foreground visibility.
 * @typedef {(targets: import('../sentinel.js').Targets) => VisibleTimeTracker} VisibleTimeHelper
 */

/**
 * Install a helper that accumulates foreground visibility time.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {VisibleTimeHelper}
 */
export function visibleTime(observer) {
  return (targets) => {
    /** @type {Map<Element, number | undefined>} */
    const inside = new Map();
    /** @type {WeakMap<Element, number>} */
    const totals = new WeakMap();
    const doc = document;
    let pageChanged = 0;
    /** @param {Element} target @param {number} time */
    const close = (target, time) => {
      const start = inside.get(target);
      if (start === undefined) return;
      totals.set(target, (totals.get(target) ?? 0) + Math.max(0, time - start));
      inside.set(target, undefined);
    };
    const visibilityChanged = () => {
      pageChanged = performance.now();
      for (const target of inside.keys()) {
        if (doc.hidden) close(target, pageChanged);
        else if (inside.get(target) === undefined) inside.set(target, pageChanged);
      }
    };
    /** @param {Element} target @param {number} time */
    const remove = (target, time) => {
      close(target, time);
      if (inside.delete(target) && !inside.size) {
        doc.removeEventListener('visibilitychange', visibilityChanged);
      }
    };
    const stop = observer.watch(targets, {
      independent: true,
      enter(target, entry) {
        if (!inside.size) doc.addEventListener('visibilitychange', visibilityChanged);
        inside.set(target, doc.hidden ? undefined : Math.max(pageChanged, entry.time));
      },
      leave(target, entry) { remove(target, entry.time); },
      reset(target) { remove(target, performance.now()); },
    });
    return {
      getMilliseconds(target) {
        const start = inside.get(target);
        return (totals.get(target) ?? 0) + (start === undefined ? 0 : Math.max(0, performance.now() - start));
      },
      stop,
    };
  };
}
