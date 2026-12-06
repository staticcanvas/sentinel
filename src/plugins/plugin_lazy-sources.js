/**
 * Hydrate responsive picture sources at the observation threshold.
 * @module
 */

/**
 * Apply deferred image and picture attributes on first entry.
 * @typedef {(targets: import('../sentinel.js').Targets) => import('../sentinel.js').WatchCleanup} LazySourcesHelper
 */

/**
 * Install a helper that loads responsive image sources on first entry.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {LazySourcesHelper}
 */
export function lazySources(observer) {
  /** @param {Element} element @param {string} name */
  const copy = (element, name) => {
    const value = element.getAttribute('data-' + name);
    if (value !== null && value !== element.getAttribute(name)) element.setAttribute(name, value);
  };
  return (targets) => {
    /** @type {WeakMap<Element, Element>} */
    const aliases = new WeakMap();
    /** @type {WeakMap<Element, Element>} */
    const pictures = new WeakMap();
    /** @type {Set<Element>} */
    const images = new Set();
    for (const target of observer['_resolveElements'](targets)) {
      const image = target.localName === 'picture' ? target.querySelector(':scope > img') : target;
      if (image?.localName !== 'img') continue;
      if (target !== image) {
        aliases.set(target, image);
        pictures.set(image, target);
      }
      images.add(image);
    }
    const stop = observer.observeOnce(images, {
      independent: true,
      enter(image) {
        const picture = image.parentElement;
        if (picture?.localName === 'picture') {
          for (const source of picture.querySelectorAll(':scope > source')) {
            copy(source, 'sizes');
            copy(source, 'srcset');
          }
        }
        copy(image, 'sizes');
        copy(image, 'srcset');
        copy(image, 'src');
      },
      reset(image, reason) {
        if (reason !== 'remove') return;
        const picture = pictures.get(image);
        if (picture) aliases.delete(picture);
        pictures.delete(image);
      },
    });
    return Object.assign(() => stop(), {
      /** @param {Element} target */
      unwatch(target) {
        stop.unwatch(aliases.get(target) ?? target);
        aliases.delete(target);
      },
    });
  };
}
