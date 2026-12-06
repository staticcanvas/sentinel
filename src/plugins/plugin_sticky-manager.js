/**
 * Configure the transform and shadow applied on entry.
 *
 * @typedef {object} StickyOptions
 * @property {boolean} [shrink=false] Apply an inline scale transform on entry.
 * @property {number} [scale=1] Scale factor used when shrink is enabled.
 * @property {boolean} [shadow=true] Apply a box shadow on entry.
 */
/**
 * Apply visibility-driven styling to a sticky element.
 *
 * @callback StickyHelper
 * @param {string} selector Document selector for one styled element.
 * @param {StickyOptions} [options] Inline styles to apply while in view.
 * @returns {() => void} Stop observation and restore the element's original transform and shadow.
 */

/**
 * Install a helper that manages inline transform and shadow styles on entry and exit.
 * Sticky positioning itself is set by the page's CSS.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {StickyHelper} Register a styled target and get a cleanup function.
 */
export function stickyManager(sentinel) {
  /** @type {StickyHelper} */
  const apply = (selector, { shrink = false, scale = 1, shadow = true } = {}) => {
    const element = document.querySelector(selector);
    if (!element || !('style' in element)) return () => {};
    const style = /** @type {CSSStyleDeclaration} */ (element.style);
    const { transform, boxShadow } = style;
    const restore = () => {
      style.transform = transform;
      style.boxShadow = boxShadow;
    };
    const stop = sentinel.watch(element, {
      enter() {
        if (shrink) style.transform = `scale(${scale})`;
        if (shadow) style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)';
      },
      leave: restore,
    });
    return () => {
      stop();
      restore();
    };
  };
  Object.assign(sentinel, { stickyManager: apply });
  return apply;
}
