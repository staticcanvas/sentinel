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
 * @returns {() => void} Stop observation and restore the targets' original inline opacity.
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
    const styles = items.map((item) => /** @type {CSSStyleDeclaration} */ (item.style));
    const original = styles.map((style) => style.opacity);
    const visible = new Set();
    const update = () => {
      items.forEach((item, index) => {
        styles[index].opacity =
          visible.size && !visible.has(item) ? String(dimOpacity) : original[index];
      });
    };
    const stop = sentinel.watch(items, {
      enter(item) {
        visible.add(item);
        update();
      },
      leave(item) {
        visible.delete(item);
        update();
      },
    });
    return () => {
      stop();
      visible.clear();
      update();
    };
  };
  Object.assign(sentinel, { spotlight: highlight });
  return highlight;
}
