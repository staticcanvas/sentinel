/**
 * @typedef {object} WaypointOptions
 * @property {string} [nav='nav a'] Document selector for links whose fragment matches a section ID.
 * @property {string} [active='active'] Single CSS class to apply to the matching link.
 */
/**
 * @callback WaypointHelper
 * @param {import('../sentinel.js').Targets} targets Sections with IDs.
 * @param {WaypointOptions} [options] Navigation links and active class.
 * @returns {() => void} Stop observing these sections. The current class remains on the link.
 */

/**
 * Install a helper that highlights the navigation link of the last section to enter view.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {WaypointHelper} Register sections and get their cleanup function.
 */
export function waypoints(sentinel) {
  /** @type {WaypointHelper} */
  const highlight = (selector, { nav = 'nav a', active = 'active' } = {}) => {
    const links = document.querySelectorAll(nav);
    return sentinel.watch(selector, {
      enter(element) {
        if (!element.id) return;
        for (const link of links) {
          link.classList.toggle(active, link.getAttribute('href') === `#${element.id}`);
        }
      },
    });
  };
  Object.assign(sentinel, { waypoints: highlight });
  return highlight;
}
