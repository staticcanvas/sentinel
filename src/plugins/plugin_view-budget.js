/**
 * Share a fixed number of active slots among visible targets.
 * @module
 */

/**
 * Set the slot limit, abortable work, and error handler.
 *
 * @typedef {object} ViewBudgetOptions
 * @property {number} [limit=2] Maximum active slots, a positive integer.
 * @property {(target: Element, signal: AbortSignal, entry: IntersectionObserverEntry) => void | Promise<void>} run Work for the slot.
 * @property {(error: unknown, target: Element) => void} [onError] Receives a non-abort failure.
 */

/**
 * Share a fixed number of active slots among visible targets.
 * @typedef {(targets: import('../sentinel.js').Targets, options: ViewBudgetOptions) => import('../sentinel.js').WatchCleanup} ViewBudgetHelper
 */

/**
 * Install a helper that gives visible targets a limited number of work slots.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {ViewBudgetHelper}
 */
export function viewBudget(observer) {
  return (targets, { limit = 2, run, onError }) => {
    if (typeof run !== 'function') throw new TypeError('ViewBudget requires a run callback.');
    if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('ViewBudget requires a positive integer limit.');
    /** @type {Map<Element, IntersectionObserverEntry>} */
    const waiting = new Map();
    /** @type {Map<Element, AbortController>} */
    const running = new Map();
    let scheduled = false;

    function schedule() {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        for (const [target, entry] of waiting) {
          if (running.size >= limit) break;
          waiting.delete(target);
          const controller = new AbortController();
          const { signal } = controller;
          running.set(target, controller);
          void Promise.resolve().then(() => {
            if (!signal.aborted) return run(target, signal, entry);
          }).catch((error) => {
            if (signal.aborted) return;
            remove(target);
            observer['_notify'](() => {
              if (onError) onError(error, target);
              else throw error;
            });
          });
        }
      });
    }

    /** @param {Element} target */
    function remove(target) {
      waiting.delete(target);
      const controller = running.get(target);
      if (!controller) return;
      running.delete(target);
      controller.abort();
      if (waiting.size) schedule();
    }

    return observer.watch(targets, {
      independent: true,
      enter(target, entry) {
        waiting.set(target, entry);
        schedule();
      },
      leave: remove,
      reset: remove,
    });
  };
}
