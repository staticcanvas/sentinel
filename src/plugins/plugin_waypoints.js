/**
 * Configure navigation scope, selection mode, and current-link attributes.
 *
 * @typedef {object} WaypointOptions
 * @property {string} [nav='nav a'] Document selector for links whose fragment matches a section ID.
 * @property {string} [active='active'] Single CSS class to apply to the matching link.
 * @property {'last-entered' | 'first-visible'} [selection='last-entered'] Choose the last entering section or the first visible section in target order.
 * @property {boolean} [ariaCurrent=false] Manage aria-current="location" on the matched navigation links.
 */
/**
 * Link observed sections to their navigation links and return cleanup.
 *
 * @callback WaypointHelper
 * @param {import('../sentinel.js').Targets} targets Sections with IDs.
 * @param {WaypointOptions} [options] Navigation links and active class.
 * @returns {import('../sentinel.js').WatchCleanup} Stop observing the sections. The last-entered selection remains on cleanup.
 */

/**
 * Install a helper that highlights a section's navigation link.
 * @param {import('../sentinel.js').Sentinel} sentinel Instance receiving the helper.
 * @returns {WaypointHelper} Register sections and get their cleanup function.
 */
export function waypoints(sentinel) {
  /** @type {WaypointHelper} */
  const highlight = (selector, {
    nav = 'nav a',
    active = 'active',
    selection = 'last-entered',
    ariaCurrent = false,
  } = {}) => {
    const targets = [...new Set(sentinel['_resolveElements'](selector))];
    const fragments = new Set(targets.flatMap((element) => element.id ? ['#' + element.id] : []));
    const links = document.querySelectorAll(nav);
    /** @param {Element} [element] Current section, if any. */
    const updateLinks = (element) => {
      const fragment = element ? '#' + element.id : null;
      for (const link of links) {
        const href = link.getAttribute('href');
        if (href === null || !fragments.has(href)) continue;
        const current = href === fragment;
        link.classList.toggle(active, current);
        if (ariaCurrent) {
          if (current) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
    };

    if (selection === 'last-entered') {
      return sentinel.watch(targets, {
        enter(element) {
          if (element.id) updateLinks(element);
        },
      });
    }

    const order = new WeakMap(targets.map((element, index) => [element, index]));
    /** @type {Set<Element>} */
    const visible = new Set();
    /** @type {Element | null | undefined} */
    let current = null;
    let queued = false;

    function schedule() {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        /** @type {Element | undefined} */
        let next;
        let firstIndex = Infinity;
        for (const element of visible) {
          const index = order.get(element) ?? Infinity;
          if (!element.id || index >= firstIndex) continue;
          next = element;
          firstIndex = index;
        }
        if (next === current) return;
        current = next;
        sentinel['_notify'](() => updateLinks(next));
      });
    }

    /** @param {Element} element */
    const remove = (element) => {
      visible.delete(element);
      schedule();
    };
    return sentinel.watch(targets, {
      independent: true,
      enter(element) {
        visible.add(element);
        schedule();
      },
      leave: remove,
      reset: remove,
    });
  };
  Object.assign(sentinel, { waypoints: highlight });
  return highlight;
}
