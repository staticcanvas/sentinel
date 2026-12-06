/**
 * Resolve a selector once, accept a single element, or iterate a collection of elements.
 * @typedef {import('../sentinel.js').Targets} Targets
 */
/**
 * Animate counters on their first qualifying entry and return cleanup.
 *
 * @callback CountHelper
 * @param {Targets} targets Elements with a finite numeric `data-target`.
 * @param {number} [duration=1200] Animation duration in milliseconds. Nonpositive or nonfinite values show the final value immediately.
 * @returns {() => void} Stop observation and cancel any pending animation frames.
 */

/**
 * Install a one-shot counter that interpolates from zero to the data-target value.
 * Reduced-motion preferences display the final value at first entry.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {CountHelper} Register counters with the given animation duration.
 */
export function counterUp(sentinel) {
  const animations = activeCounters.get(sentinel) ?? new WeakMap();
  activeCounters.set(sentinel, animations);

  /** @type {CountHelper} */
  const count = (targets, duration = 1200) => {
    const elements = sentinel['_resolveElements'](targets);
    for (const element of elements) animations.get(element)?.();

    /** @type {Set<() => void>} */
    const running = new Set();
    /** @type {(() => void) | undefined} */
    let unregister;
    const cancelAll = () => { for (const cancel of running) cancel(); };
    const stop = sentinel.once(elements, (element) => {
      animations.get(element)?.();
      const value = element.getAttribute('data-target');
      const target = Number(value);
      if (!value?.trim() || !Number.isFinite(target)) return;
      if (
        !Number.isFinite(duration) ||
        duration <= 0 ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        element.textContent = String(target);
        return;
      }
      /** @type {number | undefined} */
      let start;
      let frame = requestAnimationFrame(tick);
      running.add(cancel);
      animations.set(element, cancel);
      unregister ??= sentinel['_onDisconnect'](cancelAll);

      function cancel() {
        cancelAnimationFrame(frame);
        if (animations.get(element) === cancel) animations.delete(element);
        running.delete(cancel);
        if (!running.size) {
          unregister?.();
          unregister = undefined;
        }
      }

      /** @param {number} timestamp */
      function tick(timestamp) {
        if (animations.get(element) !== cancel) return;
        start ??= timestamp;
        const progress = Math.min((timestamp - start) / duration, 1);
        element.textContent = String(progress === 1 ? target : Math.trunc(target * progress));
        if (progress < 1) frame = requestAnimationFrame(tick);
        else cancel();
      }
    });
    return () => {
      stop();
      cancelAll();
    };
  };
  Object.assign(sentinel, { counterUp: count });
  return count;
}

/** @type {WeakMap<import('../sentinel.js').Sentinel, WeakMap<Element, () => void>>} */
const activeCounters = new WeakMap();
