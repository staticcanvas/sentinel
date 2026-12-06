import { Sentinal } from './library/sentinal.esm.js';

const toc = document.querySelector('.doc-toc');
const backToTop = document.querySelector('[data-back-to-top]');
const observer = (toc || backToTop) && typeof IntersectionObserver === 'function'
  ? new Sentinal({ threshold: 0 })
  : null;

if (observer && backToTop) {
  observer.watch(document.querySelector('.doc-header'), {
    enter() { backToTop.hidden = true; },
    leave(_header, entry) { backToTop.hidden = entry.boundingClientRect.bottom > 0; },
  });
}

if (toc) {
  const sections = Array.from(toc.querySelectorAll('a[href^="#"]'), (link) => ({
    link,
    heading: document.getElementById(decodeURIComponent(link.hash.slice(1))),
  })).filter(({ heading }) => heading);

  let current;
  let frame;

  function update() {
    frame = undefined;
    const first = sections[0];
    if (!first) return;

    const offset = parseFloat(getComputedStyle(first.heading).scrollMarginBlockStart) + 4;
    let next;
    for (const section of sections) {
      if (section.heading.getBoundingClientRect().top > offset) break;
      next = section;
    }

    const viewport = document.scrollingElement;
    const remaining = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
    if (viewport.scrollTop > 0 && remaining <= 1) {
      const anchor = sections.find(({ heading }) => heading.matches(':target'));
      const top = anchor?.heading.getBoundingClientRect().top;
      next = top > offset && top < viewport.clientHeight ? anchor : sections.at(-1);
    }

    if (next === current) return;
    current?.link.removeAttribute('aria-current');
    current = next;
    if (!current) return;
    current.link.setAttribute('aria-current', 'location');

    if (toc.scrollHeight > toc.clientHeight) {
      const item = current.link.getBoundingClientRect();
      const panel = toc.getBoundingClientRect();
      if (item.top < panel.top) toc.scrollTop += item.top - panel.top;
      if (item.bottom > panel.bottom) toc.scrollTop += item.bottom - panel.bottom;
    }
  }

  function schedule() {
    frame ??= requestAnimationFrame(update);
  }

  update();
  observer?.watch(sections.map(({ heading }) => heading), { enter: schedule, leave: schedule });
  document.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
}

window.addEventListener('pagehide', (event) => {
  if (!event.persisted) observer?.disconnect();
});
