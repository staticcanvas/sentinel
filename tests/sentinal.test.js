import assert from 'node:assert/strict';
import test from 'node:test';
import Sentinal, { Sentinal as Constructor } from '../src/sentinal.js';
import PreviousPath from '../src/sentinel.js';
import {
  counterUp,
  scrollSync,
  spotlight,
  stickyManager,
  waypoints,
} from '../src/plugins/plugins.js';

function element(attrs = {}, children = []) {
  const attributes = new Map(Object.entries(attrs));
  const classes = new Set();
  return {
    nodeType: 1,
    id: attrs.id,
    dataset: { target: attrs['data-target'] },
    style: {},
    textContent: '',
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, value),
    querySelectorAll: () => children,
    remove() {
      this.removed = true;
    },
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
      toggle: (name, enabled) => (enabled ? classes.add(name) : classes.delete(name)),
    },
  };
}

function browser(t, selectors = {}) {
  const observers = [];
  const overlays = [];
  const events = [];
  const callbacks = [];
  const errors = [];
  class Observer {
    constructor(callback, config) {
      this.callback = callback;
      this.config = config;
      const thresholds = Array.isArray(config.threshold) ? config.threshold : [config.threshold];
      if (thresholds.some((value) => value < 0 || value > 1))
        throw new RangeError('Invalid threshold');
      this.thresholds = thresholds.length ? thresholds.toSorted((a, b) => a - b) : [0];
      this.observed = new Set();
      this.records = [];
      observers.push(this);
    }
    observe(target) {
      this.observed.add(target);
    }
    unobserve(target) {
      this.observed.delete(target);
    }
    disconnect() {
      this.observed.clear();
    }
    takeRecords() {
      return this.records.splice(0);
    }
    emit(...entries) {
      this.callback(entries, this);
    }
  }
  const document = {
    querySelector: (selector) => selectors[selector]?.[0] ?? null,
    querySelectorAll: (selector) => selectors[selector] ?? [],
    createElement: () => element(),
    body: { append: (overlay) => overlays.push(overlay) },
    dispatchEvent: (event) => events.push(event),
  };
  const globals = {
    IntersectionObserver: Observer,
    document,
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (callback) => callbacks.push(callback),
    cancelAnimationFrame: (id) => {
      callbacks[id - 1] = () => {};
    },
    reportError: (error) => errors.push(error),
  };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  const entry = (target, intersectionRatio, isIntersecting = intersectionRatio > 0) => ({
    target,
    intersectionRatio,
    isIntersecting,
  });
  return {
    observers,
    overlays,
    events,
    entry,
    errors,
    nextFrame: (time) => callbacks.shift()(time),
  };
}

test('default and old-path constructors preserve the Sentinal identity', () => {
  assert.equal(Sentinal, Constructor);
  assert.equal(PreviousPath, Constructor);
  assert.throws(() => new Sentinal(), /requires IntersectionObserver/);
});

test('explicit re-registration observes appended cards without replacing sibling watches', (t) => {
  const first = element();
  const inserted = element();
  const cards = [first];
  const { observers, entry } = browser(t, { '.card': cards });
  const feed = new Sentinal();
  feed.watch('.card', { inView: 'visible' });
  cards.push(inserted);
  feed.refresh();
  assert.equal(observers[1].observed.has(inserted), false);
  const stopInserted = feed.watch(inserted, { inView: 'visible' });
  observers[1].emit(entry(first, 1), entry(inserted, 1));
  assert.equal(first.classList.contains('visible'), true);
  assert.equal(inserted.classList.contains('visible'), true);
  stopInserted();
  assert.deepEqual([...observers[1].observed], [first]);
});

test('watches selectors and toggles each requested class at the threshold', (t) => {
  const card = element();
  const root = element();
  const { observers, entry } = browser(t, { '.card': [card] });
  const transitions = [];
  const sentinal = new Sentinal({ root, threshold: 0.5, rootMargin: '20px' });
  sentinal.watch('.card', {
    addClass: 'active emphasis',
    inView: 'visible',
    outView: 'external',
    enter: () => transitions.push('enter'),
    leave: () => transitions.push('leave'),
  });
  const [observer] = observers;
  assert.deepEqual(observer.config, { root, threshold: 0.5, rootMargin: '20px' });
  observer.emit(entry(card, 0.4));
  assert.equal(card.classList.contains('external'), true);
  observer.emit(entry(card, 0.5), entry(card, 0.8));
  assert.equal(card.classList.contains('visible'), true);
  assert.equal(card.classList.contains('active'), true);
  assert.equal(card.classList.contains('emphasis'), true);
  assert.equal(card.classList.contains('external'), false);
  observer.emit(entry(card, 0.2));
  assert.deepEqual(transitions, ['leave', 'enter', 'leave']);
  assert.equal(card.classList.contains('active'), false);
});

test('cleanup functions affect only registrations they created', (t) => {
  const first = element();
  const second = element();
  const { observers } = browser(t);
  const sentinal = new Sentinal();
  const stale = sentinal.on(new Set([first, second, null]));
  const current = sentinal.toggle(first);
  stale();
  assert.deepEqual([...observers[0].observed], [first]);
  current();
  assert.equal(observers[0].observed.size, 0);
  sentinal.watch(null)();
});

test('independent watches share an observer and survive default replacement and scoped cleanup', (t) => {
  const card = element();
  const other = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const calls = [];
  const original = sentinal.watch(card, { enter: () => calls.push('original') });
  const sideEffect = sentinal.watch([card, other], {
    independent: true,
    addClass: 'visible',
    enter: (target) => calls.push(target === card ? 'card' : 'other'),
  });
  const replacement = sentinal.observeOnce(card, { enter: () => calls.push('new default') });
  original();
  const [observer] = observers;
  observer.emit(entry(card, 1), entry(other, 1));
  assert.deepEqual(calls, ['card', 'new default', 'other']);
  assert.deepEqual([...observer.observed], [other, card]);
  assert.equal(observers.length, 1);
  replacement();
  sideEffect.unwatch(card);
  assert.deepEqual([...observer.observed], [other]);
  sentinal.unwatch(other);
  assert.equal(observer.observed.size, 0);
});

test('already queued entries and callback mutations cannot reach new or removed watches', async (t) => {
  const card = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const hits = [];
  sentinal.watch(card, { enter: () => hits.push('existing') });
  const [observer] = observers;
  observer.records.push(entry(card, 1));
  sentinal.watch(card, {
    independent: true,
    progress(_target, ratio) {
      hits.push(`progress ${ratio}`);
      if (ratio === 1) {
        removed();
        sentinal.watch(card, { independent: true, enter: () => hits.push('added') });
      }
    },
    enter: () => hits.push('independent'),
  });
  const removed = sentinal.observeOnce(card, {
    independent: true,
    enter: () => hits.push('removed'),
  });
  await Promise.resolve();
  assert.deepEqual(hits, ['existing']);
  observer.emit(entry(card, 1), entry(card, 0), entry(card, 0.75));
  assert.deepEqual(hits, [
    'existing', 'progress 1', 'independent', 'progress 0', 'existing', 'progress 0.75', 'independent',
  ]);
  observer.emit(entry(card, 1));
  assert.deepEqual(hits.slice(-2), ['progress 1', 'added']);
});

test('adding a watch does not postpone a sibling transition and resets release both scopes', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const spacer = element();
  const card = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const hits = [];
  const defaultWatch = sentinal.watch([spacer, card], {
    delay: 100,
    enter: () => hits.push('default'),
    reset: (_target, reason) => hits.push(`default ${reason}`),
  });
  observers[0].emit(entry(card, 1));
  t.mock.timers.tick(75);
  const independent = sentinal.observeOnce([spacer, card], {
    independent: true,
    delay: 100,
    enter: () => hits.push('one-shot'),
    reset: (_target, reason) => hits.push(`one-shot ${reason}`),
  });
  observers[0].emit(entry(card, 1));
  t.mock.timers.tick(25);
  assert.deepEqual(hits, ['default']);
  sentinal.refresh();
  t.mock.timers.tick(100);
  assert.deepEqual(hits, [
    'default', 'default refresh', 'one-shot refresh', 'default refresh', 'one-shot refresh',
  ]);
  observers[1].emit(entry(card, 1));
  defaultWatch.unwatch(card);
  t.mock.timers.tick(100);
  assert.deepEqual(hits.slice(-3), ['default remove', 'one-shot remove', 'one-shot']);
  assert.equal(observers[1].observed.has(card), false);
  independent();
  sentinal.disconnect();
  assert.deepEqual(hits.slice(-2), ['one-shot remove', 'default remove']);
});

test('refresh preserves current watches and ignores entries from the retired observer', (t) => {
  const one = element();
  const removed = element();
  const current = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const hits = [];
  sentinal.once(one, () => hits.push('once'));
  sentinal.watch(removed, { enter: () => hits.push('removed') });
  sentinal.watch(current, { enter: () => hits.push('current') });
  observers[0].emit(entry(one, 1));
  sentinal.unwatch(removed);
  sentinal.refresh();
  assert.deepEqual([...observers[1].observed], [current]);
  observers[0].emit(entry(current, 1));
  observers[1].emit(entry(current, 1), entry(one, 1));
  assert.deepEqual(hits, ['once', 'current']);
  assert.throws(() => sentinal.setThreshold(2), RangeError);
  assert.deepEqual([...observers[1].observed], [current]);
  sentinal.setThreshold([0.2, 0.6, 1]);
  assert.deepEqual(observers[2].thresholds, [0.2, 0.6, 1]);
});

test('rapid observer notifications schedule a delayed one-shot only once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const first = element();
  const second = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const hits = [];
  sentinal.observeOnce([first, second], { delay: 30, enter: (target) => hits.push(target) });
  observers[0].emit(entry(first, 1), entry(second, 1), entry(second, 0), entry(second, 1));
  assert.deepEqual(hits, [first]);
  t.mock.timers.tick(30);
  assert.deepEqual(hits, [first, second]);
  assert.equal(observers[0].observed.size, 0);
});

test('outdated delayed changes are canceled by a reversal, unwatch, or disconnect', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const first = element();
  const card = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const hits = [];
  const watch = () =>
    sentinal.stagger([first, card], { delay: 20, enter: () => hits.push('enter') });
  watch();
  observers[0].emit(entry(card, 1), entry(card, 0));
  t.mock.timers.tick(30);
  observers[0].emit(entry(card, 1));
  sentinal.unwatch(card);
  t.mock.timers.tick(30);
  watch();
  observers[0].emit(entry(card, 1));
  sentinal.disconnect();
  t.mock.timers.tick(30);
  assert.deepEqual(hits, []);
  assert.equal(observers[0].observed.size, 0);
});

test('progress uses native ratios and reports application errors without losing the batch', (t) => {
  const card = element();
  const next = element();
  const { observers, entry, errors } = browser(t);
  const sentinal = new Sentinal();
  const ratios = [];
  sentinal.watch(card, {
    progress: (_element, ratio) => ratios.push(ratio),
    enter() {
      throw new Error('consumer callback');
    },
  });
  sentinal.reveal(next, 'fade');
  observers[0].emit(entry(card, 0.9), entry(card, 1), entry(next, 1));
  assert.deepEqual(ratios, [0.9, 1]);
  assert.equal(next.classList.contains('animate-fade'), true);
  assert.equal(errors[0].message, 'consumer callback');
});

test('plugins can change observer registrations during progress without applying stale effects', (t) => {
  const card = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  sentinal.watch(card, {
    progress() {
      sentinal.unwatch(card);
    },
    inView: 'stale',
  });
  observers[0].emit(entry(card, 1));
  assert.equal(card.classList.contains('stale'), false);
  sentinal.watch(card, {
    progress() {
      sentinal.setThreshold(0.8);
    },
    inView: 'retired',
  });
  observers[0].emit(entry(card, 1));
  assert.equal(card.classList.contains('retired'), false);
});

test('scene staggering is cancelable and lazy loading uses source attributes once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const children = [element(), element()];
  const scene = element({}, children);
  const image = element({
    'data-src': '/main.png',
    'data-srcset': '/retina.png 2x',
    'data-bg': '/back.png',
  });
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  sentinal.scene(scene, { children: 'span', addClass: 'ready', stagger: 20 });
  sentinal.lazyLoad(image);
  observers[0].emit(entry(scene, 1), entry(image, 1));
  t.mock.timers.tick(1);
  assert.equal(children[0].classList.contains('ready'), true);
  assert.equal(children[1].classList.contains('ready'), false);
  assert.equal(image.getAttribute('src'), '/main.png');
  assert.equal(image.getAttribute('srcset'), '/retina.png 2x');
  assert.equal(image.style.backgroundImage, 'url("/back.png")');
  sentinal.disconnect();
  t.mock.timers.tick(25);
  assert.equal(children[1].classList.contains('ready'), false);
});

test('debug overlays belong to their own instances and custom events preserve detail', (t) => {
  const { overlays, events } = browser(t);
  const first = new Sentinal({ debug: true });
  const second = new Sentinal({ debug: true });
  first.setThreshold(0.5);
  assert.equal(overlays[0].removed, true);
  assert.equal(overlays[1].removed, undefined);
  assert.equal(overlays[2].style.top, '50%');
  first.emit('visible', { id: 'card' });
  assert.deepEqual(events[0].detail, { id: 'card' });
  second.debug(false);
  first.disconnect();
  assert.ok(overlays.every((overlay) => overlay.removed));
});

test('waypoints and scroll sync respond to native visibility and ratio updates', (t) => {
  const section = element({ id: 'one' });
  const link = element({ href: '#one' });
  const other = element({ href: '#two' });
  const output = element();
  const { observers, entry } = browser(t, { 'nav a': [link, other], '#progress': [output] });
  const sentinal = new Sentinal();
  const highlight = sentinal.plugin(waypoints);
  assert.equal(highlight, sentinal.waypoints);
  assert.throws(() => sentinal.plugin(null), /must be a function/);
  highlight(section);
  observers[0].emit(entry(section, 1));
  assert.equal(link.classList.contains('active'), true);
  assert.equal(other.classList.contains('active'), false);
  const updates = [];
  scrollSync(sentinal)(section, { target: '#progress', update: (...args) => updates.push(args) });
  observers[0].emit(entry(section, 0.3), entry(section, 0.7));
  assert.deepEqual(updates, [
    [0.3, section, output],
    [0.7, section, output],
  ]);
});

test('spotlight and sticky manager restore prior inline styles on exit', (t) => {
  const target = element();
  const other = element();
  other.style.opacity = '0.8';
  target.style.transform = 'translateY(3px)';
  const { observers, entry } = browser(t, { '.item': [target, other], '.sticky': [target] });
  const sentinal = new Sentinal();
  spotlight(sentinal)('.item');
  observers[0].emit(entry(target, 1));
  assert.equal(other.style.opacity, '0.2');
  observers[0].emit(entry(target, 0));
  assert.equal(other.style.opacity, '0.8');
  stickyManager(sentinal)('.sticky', { shrink: true, scale: 0.9 });
  observers[0].emit(entry(target, 1));
  assert.equal(target.style.transform, 'scale(0.9)');
  assert.match(target.style.boxShadow, /20px/);
  observers[0].emit(entry(target, 0));
  assert.equal(target.style.transform, 'translateY(3px)');
});

test('counter uses time-based frames and supports negative targets', (t) => {
  const target = element({ 'data-target': '-20' });
  const { observers, entry, nextFrame } = browser(t);
  const sentinal = new Sentinal();
  counterUp(sentinal)(target, 200);
  observers[0].emit(entry(target, 1));
  nextFrame(0);
  nextFrame(100);
  assert.equal(target.textContent, '-10');
  nextFrame(200);
  assert.equal(target.textContent, '-20');
});

test('scene cleanup cancels scheduled children without affecting another watch', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const children = [element(), element()];
  const scene = element({}, children);
  const other = element();
  const { observers, entry } = browser(t);
  const sentinal = new Sentinal();
  const cancel = sentinal.scene(scene, { children: 'span', addClass: 'ready', stagger: 30 });
  sentinal.watch(other, { addClass: 'visible' });
  observers[0].emit(entry(scene, 1), entry(other, 1));
  cancel();
  t.mock.timers.tick(50);
  assert.ok(children.every((child) => !child.classList.contains('ready')));
  assert.equal(other.classList.contains('visible'), true);
});
