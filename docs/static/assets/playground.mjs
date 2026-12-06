const playground = document.querySelector('[data-playground]');
const [{ Sentinel }, { counterUp, dwell }] = await Promise.all([
  import(playground.dataset.module),
  import(playground.dataset.plugins),
]);
const root = document.querySelector('#observer-root');
const slider = document.querySelector('#threshold');
const resetButton = document.querySelector('#reset-playground');
const thresholdValue = document.querySelector('#threshold-value');
const visibility = document.querySelector('#visibility');
const count = document.querySelector('#once-count');
const lazyState = document.querySelector('#lazy-state');
const dwellState = document.querySelector('#dwell-state');
const events = document.querySelector('#events');
const image = root.querySelector('img');
const counter = document.querySelector('#counter-value');
const dwellTarget = root.querySelector('#dwell');
let sentinel;
let stopCounter;

function record(message) {
  const item = document.createElement('li');
  item.textContent = message;
  events.prepend(item);
  if (events.children.length > 8) events.lastElementChild.remove();
}

function reset() {
  stopCounter?.();
  sentinel?.disconnect();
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
  sentinel = new Sentinel({ root, threshold: Number(slider.value) / 100 });
  sentinel.reveal(root.querySelector('[data-reveal]'), {
    addClass: 'visible',
    enter() {
      visibility.textContent = 'Inside';
      record('Reveal entered');
    },
    leave() {
      visibility.textContent = 'Outside';
    },
  });
  sentinel.once(root.querySelector('[data-once]'), () => {
    count.textContent = '1';
    record('One-shot fired');
  });
  sentinel.lazyLoad(image);
  stopCounter = sentinel.plugin(counterUp)(counter, 450);
  sentinel.plugin(dwell)(dwellTarget, {
    onDwell() {
      dwellState.textContent = 'Seen';
      record('Dwell completed');
    },
  });
  sentinel.watch(dwellTarget, { independent: true, inView: 'visible' });
}

image.addEventListener('load', () => {
  lazyState.textContent = 'Loaded';
  record('Lazy asset loaded');
});
slider.addEventListener('input', () => {
  thresholdValue.value = `${slider.value}%`;
  sentinel.setThreshold(Number(slider.value) / 100);
});
resetButton.addEventListener('click', reset);
reset();
slider.disabled = false;
resetButton.disabled = false;
