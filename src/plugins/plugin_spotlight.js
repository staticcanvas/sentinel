import { manageInlineStyle } from './inline-style.js';

/**
 * Configure opacity for targets outside the observation threshold.
 *
 * @typedef {object} SpotlightOptions
 * @property {number} [dimOpacity=0.2] Inline opacity applied to out-of-view targets while at least one target is in view.
 */
/**
 * Dim out-of-view targets while a member of the group is visible.
 *
 * @callback SpotlightHelper
 * @param {string} selector Document selector for targets that support inline styles.
 * @param {SpotlightOptions} [options] Opacity used while other targets are visible.
 * @returns {import('../sentinel.js').WatchCleanup} Stop observation and restore the targets' original inline opacity.
 */

/**
 * Install a helper that dims other matching elements while a target is visible.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {SpotlightHelper} Register targets and get a function that restores their styles.
 */
export function spotlight(sentinel) {
  /** @type {SpotlightHelper} */
  const highlight = (selector, { dimOpacity = 0.2 } = {}) => {
    const items = Array.from(document.querySelectorAll(selector)).filter((item) => 'style' in item);
    /** @type {Map<Element, ReturnType<typeof manageInlineStyle>>} */
    const styles = new Map(items.map((item) => [
      item,
      manageInlineStyle(/** @type {CSSStyleDeclaration} */ (item.style), 'opacity'),
    ]));
    /** @type {Set<Element>} */
    const visible = new Set();
    const update = () => {
      for (const [item, style] of styles) {
        if (visible.size && !visible.has(item)) style.set(String(dimOpacity));
        else style.restore();
      }
    };
    return sentinel.watch(items, {
      enter(item) {
        visible.add(item);
        update();
      },
      leave(item) {
        if (visible.delete(item)) update();
      },
      reset(item, reason) {
        if (reason === 'remove') {
          styles.get(item)?.restore();
          styles.delete(item);
        }
        if (visible.delete(item)) update();
      },
    });
  };
  Object.assign(sentinel, { spotlight: highlight });
  return highlight;
}
