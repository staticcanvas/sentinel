/** Hydrate responsive picture sources at the observation threshold. @module */

/** @typedef {(targets: import('../sentinal.js').Targets) => import('../sentinal.js').WatchCleanup} LazySourcesHelper */

/** @param {import('../sentinal.js').Sentinal} observer @returns {LazySourcesHelper} */
export function lazySources(observer) {
  /** @param {Element} element @param {string} name */
  const copy = (element, name) => {
    const value = element.getAttribute('data-' + name);
    if (value !== null && value !== element.getAttribute(name)) element.setAttribute(name, value);
  };
  return (targets) => observer.observeOnce(targets, {
    independent: true,
    enter(target) {
      const picture = target.localName === 'picture';
      const image = picture ? target.querySelector(':scope > img') : target;
      if (image?.localName !== 'img') return;
      if (picture) {
        for (const source of target.querySelectorAll(':scope > source')) {
          copy(source, 'sizes');
          copy(source, 'srcset');
        }
      }
      copy(image, 'sizes');
      copy(image, 'srcset');
      copy(image, 'src');
    },
  });
}
