/** Pause managed Web Animations outside the observation area. @module */

/**
 * @typedef {object} PauseAnimationsOptions
 * @property {(target: Element) => Iterable<Animation>} [getAnimations] Select animations to manage. Defaults to animations on the target.
 */

/** @typedef {(targets: import('../sentinel.js').Targets, options?: PauseAnimationsOptions) => import('../sentinel.js').WatchCleanup} PauseAnimationsHelper */

/** @param {import('../sentinel.js').Sentinel} observer @returns {PauseAnimationsHelper} */
export function pauseAnimations(observer) {
  /** @param {Element} target */
  const getTargetAnimations = (target) => target.getAnimations?.() ?? [];
  return (targets, { getAnimations = getTargetAnimations } = {}) => {
    /** @type {Map<Element, Set<Animation>>} */
    const paused = new Map();
    /** @param {Element} target */
    const resume = (target) => {
      const animations = paused.get(target);
      if (!animations) return;
      paused.delete(target);
      for (const animation of animations) {
        if (animation.playState === 'paused') observer['_notify'](() => animation.play());
      }
    };

    return observer.watch(targets, {
      independent: true,
      enter: resume,
      leave(target) {
        const animations = paused.get(target) ?? new Set();
        for (const animation of getAnimations(target)) {
          if (animation.playState !== 'running') continue;
          observer['_notify'](() => {
            animation.pause();
            animations.add(animation);
            paused.set(target, animations);
          });
        }
      },
      reset(target, reason) {
        if (reason === 'remove') resume(target);
      },
    });
  };
}
