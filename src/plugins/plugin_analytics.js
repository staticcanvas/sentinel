/** @typedef {import('../sentinal.js').Targets} Targets */
/**
 * @callback CountHelper
 * @param {Targets} targets Elements with a finite numeric `data-target`.
 * @param {number} [duration=1200] Animation duration in milliseconds. Nonpositive or nonfinite values show the final value immediately.
 * @returns {() => void} Stop observation and cancel any pending animation frames.
 */

/**
 * Install a one-shot counter that interpolates from zero to the data-target value.
 * Reduced-motion preferences display the final value at first entry.
 * @param {import('../sentinal.js').Sentinal} sentinal Instance receiving the helper.
 * @returns {CountHelper} Register counters with the given animation duration.
 */
export function counterUp(sentinal) {
  /** @type {CountHelper} */
  const count = (targets, duration = 1200) => {
    let active = true;
    const frames = new Set();
    const stop = sentinal.once(targets, (element) => {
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
      const queue = () => {
        const id = requestAnimationFrame((timestamp) => {
          frames.delete(id);
          if (!active) return;
          start ??= timestamp;
          const progress = Math.min((timestamp - start) / duration, 1);
          element.textContent = String(progress === 1 ? target : Math.trunc(target * progress));
          if (progress < 1) queue();
        });
        frames.add(id);
      };
      queue();
    });
    return () => {
      active = false;
      stop();
      frames.forEach((id) => cancelAnimationFrame(id));
      frames.clear();
    };
  };
  Object.assign(sentinal, { counterUp: count });
  return count;
}
