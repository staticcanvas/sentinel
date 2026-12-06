import { manageInlineStyle } from './inline-style.js';

/** @type {WeakMap<import('../sentinel.js').Sentinel, WeakMap<Element, { stop(): void }>>} */
const registrations = new WeakMap();

/**
 * Configure the transform and shadow applied on entry.
 *
 * @typedef {object} StickyOptions
 * @property {boolean} [shrink=false] Apply an inline scale transform on entry.
 * @property {number} [scale=1] Scale factor used when shrink is enabled.
 * @property {boolean} [shadow=true] Apply a box shadow on entry.
 * @property {string | Element} [trigger] Observe this element for visibility. A separate, unscaled trigger is required when shrinking.
 */
/**
 * Apply visibility-driven styling to a sticky element.
 *
 * @callback StickyHelper
 * @param {string} selector Document selector for one styled element.
 * @param {StickyOptions} [options] Inline styles to apply while in view.
 * @returns {import('../sentinel.js').WatchCleanup} Stop observation and restore the element's original transform and shadow.
 * @throws {TypeError} A trigger is missing or would be scaled along with the styled element.
 */

/**
 * Install a helper that manages inline transform and shadow styles on entry and exit.
 * Sticky positioning itself is set by the page's CSS.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {StickyHelper} Register a styled target and get a cleanup function.
 */
export function stickyManager(sentinel) {
  const active = registrations.get(sentinel) ?? new WeakMap();
  registrations.set(sentinel, active);
  /** @type {StickyHelper} */
  const apply = (selector, { shrink = false, scale = 1, shadow = true, trigger } = {}) => {
    const element = document.querySelector(selector);
    if (!element || !('style' in element)) return sentinel.watch(null);
    const target = typeof trigger === 'string' ? document.querySelector(trigger) : trigger ?? element;
    if (target?.nodeType !== 1) throw new TypeError('StickyManager could not find the visibility trigger.');
    if (shrink && element.contains(target)) {
      throw new TypeError('StickyManager shrinking requires a separate trigger outside the styled element.');
    }
    active.get(element)?.stop();
    const style = /** @type {CSSStyleDeclaration} */ (element.style);
    const transform = shrink ? manageInlineStyle(style, 'transform') : undefined;
    const boxShadow = shadow ? manageInlineStyle(style, 'box-shadow') : undefined;
    const restore = () => {
      transform?.restore();
      boxShadow?.restore();
    };
    const registration = { stop() {} };
    active.set(element, registration);
    const stop = sentinel.watch(target, {
      enter() {
        transform?.set(`scale(${scale})`);
        boxShadow?.set('0 4px 20px rgba(0,0,0,0.2)');
      },
      leave: restore,
      reset(_target, reason) {
        restore();
        if (reason === 'remove' && active.get(element) === registration) active.delete(element);
      },
    });
    registration.stop = stop;
    return stop;
  };
  Object.assign(sentinel, { stickyManager: apply });
  return apply;
}
