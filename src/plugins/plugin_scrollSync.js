/**
 * Resolve a selector once, accept a single element, or iterate a collection of elements.
 * @typedef {import('../sentinel.js').Targets} Targets
 */
/**
 * Choose the output element and how native ratio samples update it.
 *
 * @typedef {object} ScrollSyncOptions
 * @property {string | Element} target Output element or selector.
 * @property {(ratio: number, element: Element, target: Element) => void} update Receives the visible fraction from 0 to 1, the observed element, and the shared output element.
 */
/**
 * Connect sampled intersection ratios to a shared output element.
 *
 * @callback ScrollSyncHelper
 * @param {Targets} targets Elements whose intersection ratio drives the output.
 * @param {ScrollSyncOptions} options Output and update callback.
 * @returns {() => void} Stop updating the output for these targets.
 */

/**
 * Install an instance helper that forwards native intersection ratio updates.
 * Set multiple instance thresholds to receive updates at finer ratio steps.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {ScrollSyncHelper} Register a ratio callback and get its cleanup function.
 */
export function scrollSync(sentinel) {
  /** @type {ScrollSyncHelper} */
  const sync = (selector, { target, update }) => {
    const output = typeof target === 'string' ? document.querySelector(target) : target;
    if (!output || typeof update !== 'function') return () => {};
    return sentinel.watch(selector, {
      progress: (element, ratio) => update(ratio, element, output),
    });
  };
  Object.assign(sentinel, { scrollSync: sync });
  return sync;
}
