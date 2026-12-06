/**
 * Qualify a continuous intersection before calling application code.
 * @module
 */

/**
 * @typedef {object} DwellOptions
 * @property {import('../sentinal.js').VisibilityCallback} onDwell Called once per target with the entry that made it eligible.
 * @property {number} [duration=1000] Continuous foreground milliseconds at or above the instance threshold. Use a positive integer no greater than 2147483647.
 */

/**
 * @callback DwellHelper
 * @param {import('../sentinal.js').Targets} targets Targets to qualify individually.
 * @param {DwellOptions} options Required callback and optional duration.
 * @returns {import('../sentinal.js').WatchCleanup} Stop these watches and discard their pending intervals, or release one owned target.
 * @throws {TypeError} The callback is missing or is not a function.
 * @throws {RangeError} The duration is outside the supported integer range.
 */

/**
 * Install a one-shot dwell helper on an existing Sentinal instance.
 * Leaving the threshold, hiding the page, or refreshing observation resets elapsed time.
 *
 * @param {import('../sentinal.js').Sentinal} sentinal Instance whose root, margin, and thresholds apply.
 * @returns {DwellHelper} Register independent dwell intervals for a set of targets.
 * @example
 * const track = sentinal.plugin(dwell);
 * const stop = track('[data-read]', {
 *   duration: 750,
 *   onDwell(element) {
 *     element.classList.add('seen');
 *   },
 * });
 */
export function dwell(sentinal) {
  /**
   * @typedef {object} PendingDwell
   * @property {IntersectionObserverEntry} entry Observer entry that made the target eligible.
   * @property {ReturnType<typeof setTimeout>} [timer] Active timeout, when the page is visible.
   */

  /** @type {DwellHelper} */
  const track = (targets, { onDwell, duration = 1000 }) => {
    if (typeof onDwell !== 'function') throw new TypeError('Dwell requires an onDwell callback.');
    if (!Number.isInteger(duration) || duration < 1 || duration > 2_147_483_647) {
      throw new RangeError('Dwell duration must be an integer from 1 to 2147483647 milliseconds.');
    }

    /** @type {Map<Element, PendingDwell>} */
    const pending = new Map();

    /**
     * @param {Element} element Target to remove from the pending set.
     * @returns {void}
     */
    function remove(element) {
      const state = pending.get(element);
      if (!state) return;
      clearTimeout(state.timer);
      pending.delete(element);
      if (!pending.size) document.removeEventListener('visibilitychange', visibilityChanged);
    }

    /**
     * @param {Element} element Eligible target.
     * @param {PendingDwell} state Current interval state.
     * @returns {void}
     */
    function start(element, state) {
      state.timer = setTimeout(() => {
        state.timer = undefined;
        if (document.hidden) return;
        stop.unwatch(element);
        if (element.isConnected) onDwell(element, state.entry);
      }, duration);
    }

    /**
     * Cancel active intervals while hidden and restart them when visible.
     * @returns {void}
     */
    function visibilityChanged() {
      for (const [element, state] of pending) {
        clearTimeout(state.timer);
        state.timer = undefined;
        if (!document.hidden) start(element, state);
      }
    }

    const stop = sentinal.watch(targets, {
      enter(element, entry) {
        if (!pending.size) document.addEventListener('visibilitychange', visibilityChanged);
        const state = { entry };
        pending.set(element, state);
        if (!document.hidden) start(element, state);
      },
      leave: remove,
      reset: remove,
    });
    return stop;
  };

  Object.assign(sentinal, { dwell: track });
  return track;
}
