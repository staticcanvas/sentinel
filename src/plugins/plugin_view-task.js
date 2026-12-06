/** Start abortable work for each visible interval. @module */

/**
 * @typedef {object} ViewTaskOptions
 * @property {(target: Element, signal: AbortSignal, entry: IntersectionObserverEntry) => void | Promise<void>} run Work for one visible interval.
 * @property {(error: unknown, target: Element) => void} [onError] Receives non-abort errors. Defaults to browser error reporting.
 */

/** @typedef {(targets: import('../sentinal.js').Targets, options: ViewTaskOptions) => import('../sentinal.js').WatchCleanup} ViewTaskHelper */

/** @param {import('../sentinal.js').Sentinal} observer @returns {ViewTaskHelper} */
export function viewTask(observer) {
  return (targets, { run, onError }) => {
    if (typeof run !== 'function') throw new TypeError('ViewTask requires a run callback.');
    /** @type {Map<Element, AbortController>} */
    const active = new Map();
    /** @param {Element} target */
    const cancel = (target) => {
      const controller = active.get(target);
      active.delete(target);
      controller?.abort();
    };
    return observer.watch(targets, {
      independent: true,
      enter(target, entry) {
        const controller = new AbortController();
        const { signal } = controller;
        active.set(target, controller);
        void Promise.resolve().then(() => {
          if (!signal.aborted) return run(target, signal, entry);
        }).catch((error) => {
          if (signal.aborted) return;
          observer['_notify'](() => {
            if (onError) onError(error, target);
            else throw error;
          });
        });
      },
      leave: cancel,
      reset: cancel,
    });
  };
}
