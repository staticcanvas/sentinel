/** Observe separate entry and exit ratios for a target. @module */

/**
 * @typedef {object} HysteresisOptions
 * @property {number} enterRatio Ratio at or above which a target enters.
 * @property {number} exitRatio Ratio below which a target leaves. Must be lower than enterRatio.
 * @property {import('../sentinal.js').VisibilityCallback} [enter] Receives the entering target.
 * @property {import('../sentinal.js').VisibilityCallback} [leave] Receives a target that previously entered.
 */

/** @typedef {(targets: import('../sentinal.js').Targets, options: HysteresisOptions) => import('../sentinal.js').WatchCleanup} HysteresisHelper */

/** @param {import('../sentinal.js').Sentinal} observer @returns {HysteresisHelper} */
export function hysteresis(observer) {
  return (targets, { enterRatio, exitRatio, enter, leave }) => {
    if (!Number.isFinite(enterRatio) || !Number.isFinite(exitRatio) ||
        !(0 <= exitRatio && exitRatio < enterRatio && enterRatio <= 1)) {
      throw new RangeError('Hysteresis requires 0 <= exitRatio < enterRatio <= 1.');
    }
    const watched = new Set(observer['_resolveElements'](targets));
    /** @type {Set<Element>} */
    const inside = new Set();
    const { root, rootMargin, scrollMargin } = observer.config;
    const native = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const { target, intersectionRatio: ratio, isIntersecting } = entry;
        if (!watched.has(target)) continue;
        if (inside.has(target)) {
          if (isIntersecting && ratio >= exitRatio) continue;
          inside.delete(target);
          if (leave) observer['_notify'](() => leave(target, entry));
        } else if (isIntersecting && ratio >= enterRatio) {
          inside.add(target);
          if (enter) observer['_notify'](() => enter(target, entry));
        }
      }
    }, { root, rootMargin, scrollMargin, threshold: [exitRatio, enterRatio] });
    const unregister = watched.size ? observer['_onDisconnect'](stop) : undefined;
    for (const element of watched) native.observe(element);

    function stop() {
      watched.clear();
      inside.clear();
      native.disconnect();
      unregister?.();
    }

    return Object.assign(stop, {
      /** @param {Element} target */
      unwatch(target) {
        if (!watched.delete(target)) return;
        inside.delete(target);
        if (watched.size) native.unobserve(target);
        else stop();
      },
    });
  };
}
