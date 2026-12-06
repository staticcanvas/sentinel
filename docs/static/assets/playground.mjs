const playground = document.querySelector('[data-playground]');
const [{ Sentinal }, { counterUp, dwell }] = await Promise.all([
  import(playground.dataset.module),
  import(playground.dataset.plugins),
]);
const root = document.querySelector('#observer-root');
const slider = document.querySelector('#threshold');
const thresholdValue = document.querySelector('#threshold-value');
const visibility = document.querySelector('#visibility');
const count = document.querySelector('#once-count');
const lazyState = document.querySelector('#lazy-state');
const dwellState = document.querySelector('#dwell-state');
const events = document.querySelector('#events');
const image = root.querySelector('img');
const counter = document.querySelector('#counter-value');
const dwellTarget = root.querySelector('#dwell');
let sentinal;
let stopCounter;

function record(message) {
  const item = document.createElement('li');
  item.textContent = message;
  events.prepend(item);
  if (events.children.length > 8) events.lastElementChild.remove();
}

function reset() {
  stopCounter?.();
  sentinal?.disconnect();
  root.scrollTop = 0;
  root.querySelector('[data-reveal]').classList.remove('visible');
  dwellTarget.classList.remove('visible');
  image.removeAttribute('src');
  visibility.textContent = 'Outside';
  count.textContent = '0';
  counter.textContent = '0';
  lazyState.textContent = 'Waiting';
  dwellState.textContent = 'Waiting';
  events.replaceChildren();
  sentinal = new Sentinal({ root, threshold: Number(slider.value) / 100 });
  sentinal.reveal(root.querySelector('[data-reveal]'), {
    addClass: 'visible',
    enter() {
      visibility.textContent = 'Inside';
      record('Reveal entered');
    },
    leave() {
      visibility.textContent = 'Outside';
    },
  });
  sentinal.once(root.querySelector('[data-once]'), () => {
    count.textContent = '1';
    record('One-shot fired');
  });
  sentinal.lazyLoad(image);
  stopCounter = sentinal.plugin(counterUp)(counter, 450);
  sentinal.plugin(dwell)(dwellTarget, {
    onDwell() {
      dwellState.textContent = 'Seen';
      record('Dwell completed');
    },
  });
  sentinal.watch(dwellTarget, { independent: true, inView: 'visible' });
}

image.addEventListener('load', () => {
  lazyState.textContent = 'Loaded';
  record('Lazy asset loaded');
});
slider.addEventListener('input', () => {
  thresholdValue.value = `${slider.value}%`;
  sentinal.setThreshold(Number(slider.value) / 100);
});
document.querySelector('#reset-playground').addEventListener('click', reset);
reset();
