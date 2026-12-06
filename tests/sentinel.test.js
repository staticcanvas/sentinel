import assert from 'node:assert/strict';
import test from 'node:test';
import Sentinel, { Sentinel as Constructor } from '../src/sentinel.js';
import PreviousPath, { Sentinal as PreviousName } from '../src/sentinal.js';
import { createSentinelLoggerLogcad } from '../src/adapters/logcad.js';
import {
  activeItem,
  exposureBatch,
  liveTargets,
  loadMore,
  pauseAnimations,
  pauseMedia,
  viewBudget,
} from '../src/plugins/extra.js';
import {
  counterUp,
  dwell,
  hysteresis,
  lazySources,
  scrollSync,
  spotlight,
  stickyManager,
  viewTask,
  visibilityStore,
  visibleTime,
  waypoints,
} from '../src/plugins/plugins.js';

function element(attrs = {}, children = []) {
  const attributes = new Map(Object.entries(attrs));
  const classes = new Set();
  const priorities = new Map();
  const styleKey = (name) => name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  return {
    nodeType: 1,
    isConnected: true,
    id: attrs.id,
    dataset: { target: attrs['data-target'] },
    style: {
      getPropertyValue(name) { return this[styleKey(name)] ?? ''; },
      getPropertyPriority(name) { return priorities.get(name) ?? ''; },
      setProperty(name, value, priority = '') {
        this[styleKey(name)] = value;
        priorities.set(name, priority);
      },
    },
    textContent: '',
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
    querySelectorAll: () => children,
    contains(target) {
      return target === this || children.some((child) => child.contains?.(target));
    },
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
  const callbacks = new Map();
  let nextFrameId = 0;
  const errors = [];
  const visibility = new EventTarget();
  const visibilityListeners = new Set();
  class Observer {
    constructor(callback, config) {
      this.callback = callback;
      this.config = config;
      this.rootMargin = config.rootMargin;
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
    hidden: false,
    querySelector: (selector) => selectors[selector]?.[0] ?? null,
    querySelectorAll: (selector) => selectors[selector] ?? [],
    createElement: () => element(),
    body: { append: (overlay) => overlays.push(overlay) },
    dispatchEvent: (event) => events.push(event),
    addEventListener(type, listener) {
      visibilityListeners.add(listener);
      visibility.addEventListener(type, listener);
    },
    removeEventListener(type, listener) {
      visibilityListeners.delete(listener);
      visibility.removeEventListener(type, listener);
    },
  };
  const globals = {
    IntersectionObserver: Observer,
    document,
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame(callback) {
      const id = ++nextFrameId;
      callbacks.set(id, callback);
      return id;
    },
    cancelAnimationFrame: (id) => callbacks.delete(id),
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
    visibilityListeners,
    setHidden(hidden) {
      document.hidden = hidden;
      visibility.dispatchEvent(new Event('visibilitychange'));
    },
    nextFrame(time) {
      for (const [id, callback] of [...callbacks]) {
        if (callbacks.delete(id)) callback(time);
      }
    },
    pendingFrameCount: () => callbacks.size,
  };
}

test('Logcad receives scoped lifecycle and visibility diagnostics without browser objects', (t) => {
  const { observers, entry } = browser(t);
  const calls = [];
  const logcad = {
    logd(style, action, message, detail, trace) {
      assert.equal(this, logcad);
      calls.push({ style, action, message, detail, trace });
    },
  };
  const logger = createSentinelLoggerLogcad({ default: logcad }, { label: 'Cards' });
  const sentinel = new Sentinel({ logger });
  const target = element({ id: 'private-id' });
  const stop = sentinel.watch(target);
  observers[0].emit(entry(target, 0.75), entry(target, 0.5), entry(target, 0.1));
  stop.unwatch(target);
  stop();
  sentinel.watch(target, { independent: true });
  sentinel.unwatch(target);
  sentinel.setThreshold(0.5);
  sentinel.disconnect();

  assert.deepEqual(
    calls.map(({ action }) => action),
    ['init', 'watch', 'enter', 'leave', 'unwatch', 'watch', 'unwatch', 'refresh', 'disconnect']
  );
  assert.deepEqual(calls[2].detail, { watchId: 1, ratio: 0.75, once: false });
  assert.deepEqual(calls[7].detail, { thresholds: [0.5], targetCount: 0 });
  assert.ok(calls.every(({ style, trace }) => style.name === 'Cards' && !style.persistHistory && !trace));
  assert.equal(JSON.stringify(calls).includes('private-id'), false);

  createSentinelLoggerLogcad(logcad, { trace: true, persistHistory: true })('init', 'Started', {});
  assert.equal(calls.at(-1).style.persistHistory, true);
  assert.equal(calls.at(-1).trace, true);
  assert.throws(() => createSentinelLoggerLogcad({}), /logd/);
});

test('diagnostic exceptions leave one-shot effects and cleanup intact', (t) => {
  const { observers, entry, errors } = browser(t);
  const sentinel = new Sentinel({
    logger() { throw new Error('Log handler failed'); },
  });
  const target = element();
  let entries = 0;
  sentinel.once(target, () => { entries += 1; });
  observers[0].emit(entry(target, 1), entry(target, 1));
  assert.equal(entries, 1);
  assert.equal(observers[0].observed.has(target), false);
  assert.deepEqual(errors, []);
  sentinel.disconnect();
});

test('visibilityStore caches snapshots, coalesces updates, and drops listeners on disconnect', async (t) => {
  const { observers, entry } = browser(t);
  const observer = new Sentinel();
  const first = element();
  const second = element();
  const store = observer.plugin(visibilityStore)([first, second]);
  const changes = [];
  store.subscribe(() => changes.push(store.getSnapshot()));
  assert.equal(store.getSnapshot(), store.getSnapshot());
  observers[0].emit(entry(first, 1), entry(second, 1));
  await Promise.resolve();
  assert.deepEqual(changes, [[first, second]]);
  assert.ok(Object.isFrozen(changes[0]));
  observer.disconnect();
  assert.deepEqual(store.getSnapshot(), []);
  await Promise.resolve();
  assert.equal(changes.length, 1);
});

test('visibleTime accumulates visible intervals and excludes time when the document is hidden', (t) => {
  const { observers, entry, setHidden, visibilityListeners } = browser(t);
  const target = element();
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const observer = new Sentinel();
  const tracker = observer.plugin(visibleTime)(target);
  observers[0].emit({ ...entry(target, 1), time: now });
  now = 40;
  setHidden(true);
  now = 100;
  assert.equal(tracker.getMilliseconds(target), 40);
  setHidden(false);
  now = 125;
  observers[0].emit({ ...entry(target, 0), time: now });
  now = 150;
  observers[0].emit({ ...entry(target, 1), time: now });
  now = 160;
  observer.disconnect();
  now = 500;
  assert.equal(tracker.getMilliseconds(target), 75);
  assert.equal(visibilityListeners.size, 0);
});

test('viewTask aborts before starting and during a watch, and reports live failures', async (t) => {
  const { observers, entry } = browser(t);
  const target = element();
  const observer = new Sentinel();
  const signals = [];
  const errors = [];
  const stop = observer.plugin(viewTask)(target, {
    run(_target, signal) {
      signals.push(signal);
      if (signals.length === 2) throw new Error('task failed');
    },
    onError(error) { errors.push(error.message); },
  });
  observers[0].emit(entry(target, 1), entry(target, 0));
  await Promise.resolve();
  assert.equal(signals.length, 0);
  observers[0].emit(entry(target, 1));
  await Promise.resolve();
  observer.refresh();
  assert.equal(signals[0].aborted, true);
  observers[1].emit(entry(target, 1));
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual(errors, ['task failed']);
  stop();
  assert.equal(signals[1].aborted, true);
});

test('lazySources assigns picture sources before the fallback and runs only once', (t) => {
  const { observers, entry } = browser(t);
  const observer = new Sentinel();
  const writes = [];
  const img = Object.assign(element({ 'data-sizes': '100vw', 'data-srcset': 'card.webp 1200w', 'data-src': 'card.png' }), {
    localName: 'img',
    setAttribute(name) { writes.push('img:' + name); },
  });
  const source = Object.assign(element({ 'data-srcset': 'card.avif 1200w' }), {
    setAttribute(name) { writes.push('source:' + name); },
  });
  const picture = Object.assign(element(), {
    localName: 'picture',
    querySelector: () => img,
    querySelectorAll: () => [source],
  });
  img.parentElement = picture;
  let enters = 0;
  observer.watch(picture, { enter() { enters++; } });
  const load = observer.plugin(lazySources);
  load(picture).unwatch(picture);
  assert.equal(observers[0].observed.has(img), false);
  load([picture, img]);
  observers[0].emit(entry(picture, 1), entry(img, 1), entry(img, 1));
  assert.deepEqual(writes, ['source:srcset', 'img:sizes', 'img:srcset', 'img:src']);
  assert.equal(enters, 1);
  assert.equal(observers[0].observed.has(picture), true);
});

test('hysteresis keeps the previous state in the gap and cleans up its native observer', (t) => {
  const { observers, entry } = browser(t);
  const observer = new Sentinel();
  const target = element();
  const events = [];
  const track = observer.plugin(hysteresis);
  assert.throws(() => track(target, { enterRatio: 0.3, exitRatio: 0.6 }), RangeError);
  track(target, {
    enterRatio: 0.6, exitRatio: 0.3,
    enter: () => events.push('enter'), leave: () => events.push('leave'),
  });
  const native = observers[1];
  native.emit(entry(target, 0.4), entry(target, 0.6), entry(target, 0.3), entry(target, 0.2));
  assert.deepEqual(events, ['enter', 'leave']);
  observer.disconnect();
  native.emit(entry(target, 1));
  assert.equal(native.observed.size, 0);
  assert.deepEqual(events, ['enter', 'leave']);
});

test('liveTargets reconciles membership and record keys, and stops on disconnect', (t) => {
  const { observers, entry } = browser(t);
  let mutate;
  let disconnected = false;
  globalThis.MutationObserver = class {
    constructor(callback) { mutate = callback; }
    observe() {}
    disconnect() { disconnected = true; }
  };
  t.after(() => { delete globalThis.MutationObserver; });
  const observer = new Sentinel();
  const first = element();
  const second = element();
  const keys = new Map([[first, 'draft'], [second, 'preview']]);
  let matches = [first];
  const root = { querySelectorAll: () => matches };
  const entered = [];
  observer.plugin(liveTargets)(root, '.result', {
    getKey: (target) => keys.get(target),
    enter: (target) => entered.push(keys.get(target)),
  });
  assert.deepEqual([...observers[0].observed], [first]);
  matches = [second];
  mutate();
  observers[0].emit(entry(first, 1), entry(second, 1));
  assert.deepEqual(entered, ['preview']);
  mutate();
  observers[0].emit(entry(second, 1));
  assert.deepEqual(entered, ['preview']);
  keys.set(second, 'published');
  mutate();
  observers[0].emit(entry(second, 1));
  assert.deepEqual(entered, ['preview', 'published']);
  observer.disconnect();
  matches = [first];
  mutate();
  assert.equal(disconnected, true);
  assert.equal(observers[0].observed.size, 0);
});

test('pauseAnimations resumes only animations it paused and releases them on teardown', (t) => {
  const { observers, entry } = browser(t);
  const observer = new Sentinel();
  const target = element();
  const running = {
    playState: 'running',
    pause() { this.playState = 'paused'; },
    play() { this.playState = 'running'; },
  };
  const ownedByUser = { playState: 'paused' };
  observer.plugin(pauseAnimations)(target, { getAnimations: () => [running, ownedByUser] });
  observers[0].emit(entry(target, 0));
  assert.equal(running.playState, 'paused');
  observers[0].emit(entry(target, 1));
  assert.equal(running.playState, 'running');
  observers[0].emit(entry(target, 0));
  observer.disconnect();
  assert.equal(running.playState, 'running');
  assert.equal(ownedByUser.playState, 'paused');
});

test('viewBudget drains visible candidates in order and aborts slots at teardown', async (t) => {
  const { observers, entry } = browser(t);
  const observer = new Sentinel();
  const first = element();
  const canceled = element();
  const third = element();
  const started = new Map();
  const stop = observer.plugin(viewBudget)([first, canceled, third], {
    limit: 1,
    run(target, signal) { started.set(target, signal); },
  });
  observers[0].emit(entry(first, 1), entry(canceled, 1), entry(third, 1));
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual([...started.keys()], [first]);
  observers[0].emit(entry(canceled, 0), entry(first, 0));
  assert.equal(started.get(first).aborted, true);
  await Promise.resolve();
  await Promise.resolve();
  assert.deepEqual([...started.keys()], [first, third]);
  stop();
  assert.equal(started.get(third).aborted, true);
});

test('exposureBatch flushes by count or delay and drops queued data on disconnect', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { observers, entry } = browser(t);
  const observer = new Sentinel();
  const elements = Array.from({ length: 4 }, () => element());
  const batches = [];
  observer.plugin(exposureBatch)(elements, {
    maxSize: 2, delay: 20,
    onBatch: (items) => batches.push(items.map(({ target }) => target)),
  });
  observers[0].emit(entry(elements[0], 1), entry(elements[0], 1), entry(elements[1], 1));
  assert.deepEqual(batches, [elements.slice(0, 2)]);
  observers[0].emit(entry(elements[2], 1));
  t.mock.timers.tick(20);
  assert.deepEqual(batches, [elements.slice(0, 2), [elements[2]]]);
  observers[0].emit(entry(elements[3], 1));
  observer.disconnect();
  t.mock.timers.tick(20);
  assert.equal(batches.length, 2);
});

test('activeItem batches ratio changes, keeps the selected item on ties, and clears it on stop', async (t) => {
  const { observers, entry } = browser(t);
  const observer = new Sentinel({ threshold: [0.25, 0.5, 0.75] });
  const first = element();
  const second = element();
  const changes = [];
  const selection = observer.plugin(activeItem)([first, second], (next, previous) => {
    previous?.removeAttribute('aria-current');
    next?.setAttribute('aria-current', 'true');
    changes.push(next);
  });
  observers[0].emit(entry(first, 0.5), entry(second, 0.75));
  await Promise.resolve();
  assert.equal(selection.getActive(), second);
  observers[0].emit(entry(first, 0.75));
  await Promise.resolve();
  assert.deepEqual(changes, [second]);
  observers[0].emit(entry(second, 0.2));
  await Promise.resolve();
  assert.deepEqual(changes, [second, first]);
  assert.equal(first.getAttribute('aria-current'), 'true');
  selection.stop();
  selection.stop();
  assert.equal(selection.getActive(), null);
  assert.equal(first.getAttribute('aria-current'), null);
  assert.deepEqual(changes, [second, first, null]);
  const disconnected = observer.plugin(activeItem)(first, (next) => changes.push(next));
  observers[0].emit(entry(first, 1));
  await Promise.resolve();
  observer.disconnect();
  assert.equal(disconnected.getActive(), null);
  assert.deepEqual(changes, [second, first, null, first, null]);
});

test('default and old-path constructors preserve the Sentinel identity', () => {
  assert.equal(Sentinel, Constructor);
  assert.equal(PreviousPath, Constructor);
  assert.equal(PreviousName, Constructor);
  assert.throws(() => new Sentinel(), /requires IntersectionObserver/);
});

test('forwards nested scroll margins through observer refresh and ignores non-target values', (t) => {
  const { observers } = browser(t);
  const instance = new Sentinel({ scrollMargin: '12px 0px' });
  const target = element();
  instance.watch([null, 42, target]);
  instance.watch(42)();
  instance.unwatch(true);
  instance.refresh();
  assert.deepEqual([...observers[1].observed], [target]);
  assert.equal(observers[0].config.scrollMargin, '12px 0px');
  assert.equal(observers[1].config.scrollMargin, '12px 0px');
});

test('dwell counts a continuous foreground interval once for each target', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const first = element();
  const second = element();
  const { observers, entry, setHidden, visibilityListeners } = browser(t);
  const sentinel = new Sentinel({ threshold: 0.5 });
  const hits = [];
  sentinel.plugin(dwell)([first, second], {
    duration: 100,
    onDwell: (target, sample) => hits.push([target, sample]),
  });
  const [observer] = observers;
  observer.emit(entry(first, 0.75));
  t.mock.timers.tick(60);
  observer.emit(entry(first, 0.4));
  t.mock.timers.tick(60);
  assert.deepEqual(hits, []);

  const firstVisible = entry(first, 0.6);
  const secondVisible = entry(second, 0.9);
  observer.emit(firstVisible);
  t.mock.timers.tick(60);
  setHidden(true);
  observer.emit(secondVisible);
  t.mock.timers.tick(200);
  assert.deepEqual(hits, []);

  setHidden(false);
  t.mock.timers.tick(99);
  assert.deepEqual(hits, []);
  t.mock.timers.tick(1);
  assert.deepEqual(hits, [[first, firstVisible], [second, secondVisible]]);
  assert.equal(observer.observed.size, 0);
  assert.equal(visibilityListeners.size, 0);
  observer.emit(entry(first, 1));
  t.mock.timers.tick(100);
  assert.equal(hits.length, 2);
});

test('dwell releases timers on refresh, replacement, unwatch, and disconnect', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const target = element();
  const { observers, entry, visibilityListeners } = browser(t);
  const sentinel = new Sentinel();
  const track = sentinel.plugin(dwell);
  const hits = [];
  const options = { onDwell: (value) => hits.push(value) };
  track(target, options);
  observers[0].emit(entry(target, 0.9));
  t.mock.timers.tick(999);
  sentinel.setThreshold(0.75);
  t.mock.timers.tick(1);
  assert.deepEqual(hits, []);
  assert.equal(visibilityListeners.size, 0);
  observers[1].emit(entry(target, 0.9));
  t.mock.timers.tick(1000);
  assert.deepEqual(hits, [target]);

  const stale = track(target, options);
  observers[1].emit(entry(target, 1));
  const replacement = sentinel.plugin(dwell)(target, options);
  t.mock.timers.tick(1000);
  assert.equal(hits.length, 1);
  stale();
  t.mock.timers.tick(1000);
  assert.equal(hits.length, 1);
  assert.equal(observers[1].observed.has(target), true);
  observers[1].emit(entry(target, 1));
  replacement();
  track(target, options);
  observers[1].emit(entry(target, 1));
  sentinel.unwatch(target);
  track(target, options);
  observers[1].emit(entry(target, 1));
  sentinel.disconnect();
  t.mock.timers.tick(1000);
  assert.equal(hits.length, 1);
  assert.equal(visibilityListeners.size, 0);
});

test('dwell rejects invalid intervals and skips targets detached before completion', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const target = element();
  const { observers, entry, visibilityListeners } = browser(t);
  const sentinel = new Sentinel();
  const track = sentinel.plugin(dwell);
  assert.throws(() => track(target, {}), TypeError);
  for (const duration of [0, 1.5, NaN, Infinity, 2_147_483_648]) {
    assert.throws(() => track(target, { duration, onDwell() {} }), RangeError);
  }
  assert.equal(observers[0].observed.size, 0);
  track(target, { duration: 10, onDwell: () => assert.fail('target was removed') });
  observers[0].emit(entry(target, 1));
  target.isConnected = false;
  t.mock.timers.tick(10);
  assert.equal(observers[0].observed.size, 0);
  assert.equal(visibilityListeners.size, 0);
});

test('loadMore joins concurrent requests, preserves its state on refresh, and stops at the last page', async (t) => {
  const marker = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const requests = [];
  const pager = sentinel.plugin(loadMore)(marker, {
    loadPage(signal) {
      const page = Promise.withResolvers();
      requests.push({ ...page, signal });
      return page.promise;
    },
    onError: () => assert.fail('unexpected page failure'),
  });

  observers[0].emit(entry(marker, 1));
  const first = pager.load();
  assert.equal(pager.load(), first);
  await Promise.resolve();
  assert.equal(requests.length, 1);
  observers[0].emit(entry(marker, 0), entry(marker, 1));
  assert.equal(pager.load(), first);
  requests[0].resolve(true);
  await first;

  sentinel.refresh();
  observers[1].emit(entry(marker, 1));
  await Promise.resolve();
  assert.equal(requests.length, 1);
  observers[1].emit(entry(marker, 0), entry(marker, 1));
  const second = pager.load();
  await Promise.resolve();
  assert.equal(requests.length, 2);
  requests[1].resolve(false);
  await second;
  assert.equal(requests[1].signal.aborted, false);
  assert.equal(observers[1].observed.has(marker), false);
  await pager.load();
  assert.equal(requests.length, 2);
});

test('loadMore exposes errors for manual retry and aborts pending work on teardown', async (t) => {
  const marker = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const errors = [];
  const request = Promise.withResolvers();
  let signal;
  const install = sentinel.plugin(loadMore);
  assert.throws(() => install(null, { loadPage() {}, onError() {} }), TypeError);
  const pager = install(marker, {
    loadPage: (received) => {
      if (!errors.length) throw new Error('retry required');
      signal = received;
      return request.promise;
    },
    onError: (error) => errors.push(error),
  });
  observers[0].emit(entry(marker, 1));
  await pager.load();
  assert.deepEqual(errors.map((error) => error.message), ['retry required']);
  const retry = pager.load();
  await Promise.resolve();
  assert.equal(signal.aborted, false);
  sentinel.disconnect();
  assert.equal(signal.aborted, true);
  await pager.load();
  request.reject(new Error('aborted'));
  await retry;
  assert.equal(errors.length, 1);
});

test('pauseMedia respects presentation modes, reacts to visibility, and releases its listeners', (t) => {
  const doc = Object.assign(new EventTarget(), {
    hidden: false,
    pictureInPictureElement: null,
    fullscreenElement: null,
  });
  const video = Object.assign(new EventTarget(), element(), {
    localName: 'video',
    ownerDocument: doc,
    getRootNode: () => doc,
    paused: false,
    pause() { this.paused = true; },
  });
  const other = element();
  const { observers, entry } = browser(t, { '.feed': [video, other] });
  const sentinel = new Sentinel();
  const protect = sentinel.plugin(pauseMedia);
  protect('.feed');
  const [observer] = observers;
  observer.emit(entry(video, 1), entry(other, 0));
  assert.equal(video.paused, false);

  doc.pictureInPictureElement = video;
  observer.emit(entry(video, 0));
  assert.equal(video.paused, false);
  doc.pictureInPictureElement = null;
  video.dispatchEvent(new Event('leavepictureinpicture'));
  assert.equal(video.paused, true);

  video.paused = false;
  video.dispatchEvent(new Event('playing'));
  assert.equal(video.paused, true);
  video.paused = false;
  doc.pictureInPictureElement = video;
  video.dispatchEvent(new Event('playing'));
  assert.equal(video.paused, false);
  doc.pictureInPictureElement = null;
  video.dispatchEvent(new Event('leavepictureinpicture'));
  assert.equal(video.paused, true);
  observer.emit(entry(video, 1));
  assert.equal(video.paused, true);

  video.paused = false;
  doc.fullscreenElement = { contains: (target) => target === video };
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(video.paused, false);
  doc.fullscreenElement = null;
  doc.dispatchEvent(new Event('fullscreenchange'));
  assert.equal(video.paused, true);
  sentinel.disconnect();
  video.paused = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  video.dispatchEvent(new Event('leavepictureinpicture'));
  video.dispatchEvent(new Event('playing'));
  assert.equal(video.paused, false);

  protect(video, { pauseWhenHidden: false });
  observer.emit(entry(video, 1));
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(video.paused, false);
  video.webkitPresentationMode = 'picture-in-picture';
  observer.emit(entry(video, 0));
  assert.equal(video.paused, false);
  video.webkitPresentationMode = 'inline';
  video.dispatchEvent(new Event('webkitpresentationmodechanged'));
  assert.equal(video.paused, true);
});

test('explicit re-registration observes appended cards without replacing sibling watches', (t) => {
  const first = element();
  const inserted = element();
  const cards = [first];
  const { observers, entry } = browser(t, { '.card': cards });
  const feed = new Sentinel();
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
  const sentinel = new Sentinel({ root, threshold: 0.5, rootMargin: '20px' });
  sentinel.watch('.card', {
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
  const sentinel = new Sentinel();
  const stale = sentinel.on(new Set([first, second, null]));
  const current = sentinel.toggle(first);
  stale();
  assert.deepEqual([...observers[0].observed], [first]);
  current();
  assert.equal(observers[0].observed.size, 0);
  sentinel.watch(null)();
});

test('independent watches share an observer and survive default replacement and scoped cleanup', (t) => {
  const card = element();
  const other = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const calls = [];
  const original = sentinel.watch(card, { enter: () => calls.push('original') });
  const sideEffect = sentinel.watch([card, other], {
    independent: true,
    addClass: 'visible',
    enter: (target) => calls.push(target === card ? 'card' : 'other'),
  });
  const replacement = sentinel.observeOnce(card, { enter: () => calls.push('new default') });
  original();
  const [observer] = observers;
  observer.emit(entry(card, 1), entry(other, 1));
  assert.deepEqual(calls, ['card', 'new default', 'other']);
  assert.deepEqual([...observer.observed], [other, card]);
  assert.equal(observers.length, 1);
  replacement();
  sideEffect.unwatch(card);
  assert.deepEqual([...observer.observed], [other]);
  sentinel.unwatch(other);
  assert.equal(observer.observed.size, 0);
});

test('already queued entries and callback mutations cannot reach new or removed watches', async (t) => {
  const card = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const hits = [];
  sentinel.watch(card, { enter: () => hits.push('existing') });
  const [observer] = observers;
  observer.records.push(entry(card, 1));
  sentinel.watch(card, {
    independent: true,
    progress(_target, ratio) {
      hits.push(`progress ${ratio}`);
      if (ratio === 1) {
        removed();
        sentinel.watch(card, { independent: true, enter: () => hits.push('added') });
      }
    },
    enter: () => hits.push('independent'),
  });
  const removed = sentinel.observeOnce(card, {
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
  const sentinel = new Sentinel();
  const hits = [];
  const defaultWatch = sentinel.watch([spacer, card], {
    delay: 100,
    enter: () => hits.push('default'),
    reset: (_target, reason) => hits.push(`default ${reason}`),
  });
  observers[0].emit(entry(card, 1));
  t.mock.timers.tick(75);
  const independent = sentinel.observeOnce([spacer, card], {
    independent: true,
    delay: 100,
    enter: () => hits.push('one-shot'),
    reset: (_target, reason) => hits.push(`one-shot ${reason}`),
  });
  observers[0].emit(entry(card, 1));
  t.mock.timers.tick(25);
  assert.deepEqual(hits, ['default']);
  sentinel.refresh();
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
  sentinel.disconnect();
  assert.deepEqual(hits.slice(-2), ['one-shot remove', 'default remove']);
});

test('dwell coexists with a default watch on the same target in either registration order', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const first = element();
  const second = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const seen = [];
  const track = sentinel.plugin(dwell);
  const options = { duration: 10, onDwell: (element) => seen.push(element) };
  sentinel.watch(first, { inView: 'visible' });
  track([first, second], options);
  sentinel.watch(second, { inView: 'visible' });
  const [observer] = observers;
  observer.emit(entry(first, 1), entry(second, 1));
  assert.equal(first.classList.contains('visible'), true);
  assert.equal(second.classList.contains('visible'), true);
  t.mock.timers.tick(10);
  assert.deepEqual(seen, [first, second]);
  assert.deepEqual(observer.observed, new Set([first, second]));
  observer.emit(entry(first, 0), entry(second, 0));
  assert.equal(first.classList.contains('visible'), false);
  assert.equal(second.classList.contains('visible'), false);
});

test('refresh preserves current watches and ignores entries from the retired observer', (t) => {
  const one = element();
  const removed = element();
  const current = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const hits = [];
  sentinel.once(one, () => hits.push('once'));
  sentinel.watch(removed, { enter: () => hits.push('removed') });
  sentinel.watch(current, { enter: () => hits.push('current') });
  observers[0].emit(entry(one, 1));
  sentinel.unwatch(removed);
  sentinel.refresh();
  assert.deepEqual([...observers[1].observed], [current]);
  observers[0].emit(entry(current, 1));
  observers[1].emit(entry(current, 1), entry(one, 1));
  assert.deepEqual(hits, ['once', 'current']);
  assert.throws(() => sentinel.setThreshold(2), RangeError);
  assert.deepEqual([...observers[1].observed], [current]);
  sentinel.setThreshold([0.2, 0.6, 1]);
  assert.deepEqual(observers[2].thresholds, [0.2, 0.6, 1]);
});

test('rapid observer notifications schedule a delayed one-shot only once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const first = element();
  const second = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const hits = [];
  sentinel.observeOnce([first, second], { delay: 30, enter: (target) => hits.push(target) });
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
  const sentinel = new Sentinel();
  const hits = [];
  const watch = () =>
    sentinel.stagger([first, card], { delay: 20, enter: () => hits.push('enter') });
  watch();
  observers[0].emit(entry(card, 1), entry(card, 0));
  t.mock.timers.tick(30);
  observers[0].emit(entry(card, 1));
  sentinel.unwatch(card);
  t.mock.timers.tick(30);
  watch();
  observers[0].emit(entry(card, 1));
  sentinel.disconnect();
  t.mock.timers.tick(30);
  assert.deepEqual(hits, []);
  assert.equal(observers[0].observed.size, 0);
});

test('progress uses native ratios and reports application errors without losing the batch', (t) => {
  const card = element();
  const next = element();
  const { observers, entry, errors } = browser(t);
  const sentinel = new Sentinel();
  const ratios = [];
  sentinel.watch(card, {
    progress: (_element, ratio) => ratios.push(ratio),
    enter() {
      throw new Error('consumer callback');
    },
  });
  sentinel.reveal(next, 'fade');
  observers[0].emit(entry(card, 0.9), entry(card, 1), entry(next, 1));
  assert.deepEqual(ratios, [0.9, 1]);
  assert.equal(next.classList.contains('animate-fade'), true);
  assert.equal(errors[0].message, 'consumer callback');
});

test('plugins can change observer registrations during progress without applying stale effects', (t) => {
  const card = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  sentinel.watch(card, {
    progress() {
      sentinel.unwatch(card);
    },
    inView: 'stale',
  });
  observers[0].emit(entry(card, 1));
  assert.equal(card.classList.contains('stale'), false);
  sentinel.watch(card, {
    progress() {
      sentinel.setThreshold(0.8);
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
  const sentinel = new Sentinel();
  sentinel.scene(scene, { children: 'span', addClass: 'ready', stagger: 20 });
  sentinel.lazyLoad(image);
  observers[0].emit(entry(scene, 1), entry(image, 1));
  t.mock.timers.tick(1);
  assert.equal(children[0].classList.contains('ready'), true);
  assert.equal(children[1].classList.contains('ready'), false);
  assert.equal(image.getAttribute('src'), '/main.png');
  assert.equal(image.getAttribute('srcset'), '/retina.png 2x');
  assert.equal(image.style.backgroundImage, 'url("/back.png")');
  sentinel.disconnect();
  t.mock.timers.tick(25);
  assert.equal(children[1].classList.contains('ready'), false);
});

test('debug overlays belong to their own instances and custom events preserve detail', (t) => {
  const { overlays, events } = browser(t);
  const first = new Sentinel({ debug: true });
  const second = new Sentinel({ debug: true });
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
  const other = element({ href: '/elsewhere', 'aria-current': 'page' });
  other.classList.add('active');
  const output = element();
  const { observers, entry } = browser(t, { 'nav a': [link, other], '#progress': [output] });
  const sentinel = new Sentinel();
  const highlight = sentinel.plugin(waypoints);
  assert.equal(highlight, sentinel.waypoints);
  assert.throws(() => sentinel.plugin(null), /must be a function/);
  highlight(section, { ariaCurrent: true });
  observers[0].emit(entry(section, 1));
  assert.equal(link.classList.contains('active'), true);
  assert.equal(other.classList.contains('active'), true);
  assert.equal(other.getAttribute('aria-current'), 'page');
  const updates = [];
  scrollSync(sentinel)(section, { target: '#progress', update: (...args) => updates.push(args) });
  observers[0].emit(entry(section, 0.3), entry(section, 0.7));
  assert.deepEqual(updates, [
    [0.3, section, output],
    [0.7, section, output],
  ]);
});

test('first-visible waypoints use target order, expose current location, and clear on removal', async (t) => {
  const setup = element({ id: 'setup' });
  const options = element({ id: 'options' });
  const setupLink = element({ href: '#setup' });
  const optionsLink = element({ href: '#options' });
  const unrelated = element({ href: '#other', 'aria-current': 'page' });
  unrelated.classList.add('active');
  const { observers, entry } = browser(t, { 'nav a': [setupLink, optionsLink, unrelated] });
  const sentinel = new Sentinel();
  let entered = 0;
  sentinel.watch(setup, { enter() { entered++; } });
  const stop = sentinel.plugin(waypoints)([setup, options], { selection: 'first-visible', ariaCurrent: true });
  const [observer] = observers;
  observer.emit(entry(options, 1), entry(setup, 1));
  await Promise.resolve();
  assert.equal(entered, 1);
  assert.equal(setupLink.getAttribute('aria-current'), 'location');
  assert.equal(optionsLink.getAttribute('aria-current'), null);
  observer.emit(entry(setup, 0));
  await Promise.resolve();
  assert.equal(optionsLink.getAttribute('aria-current'), 'location');
  observer.emit(entry(setup, 1));
  await Promise.resolve();
  assert.equal(setupLink.getAttribute('aria-current'), 'location');
  stop();
  await Promise.resolve();
  assert.equal(setupLink.getAttribute('aria-current'), null);
  assert.equal(setupLink.classList.contains('active'), false);
  assert.equal(unrelated.classList.contains('active'), true);
  assert.equal(unrelated.getAttribute('aria-current'), 'page');
  assert.equal(observer.observed.has(setup), true);
});

test('spotlight releases styles and visibility state when targets are removed', (t) => {
  const target = element();
  const other = element();
  other.style.setProperty('opacity', '0.8', 'important');
  const { observers, entry } = browser(t, { '.item': [target, other] });
  const sentinel = new Sentinel();
  const stop = spotlight(sentinel)('.item');
  observers[0].emit(entry(target, 1));
  assert.equal(other.style.opacity, '0.2');
  sentinel.unwatch(target);
  assert.equal(other.style.opacity, '0.8');
  assert.equal(other.style.getPropertyPriority('opacity'), 'important');
  observers[0].emit(entry(other, 1));
  sentinel.disconnect();
  stop();
  assert.equal(other.style.opacity, '0.8');

  spotlight(sentinel)('.item');
  observers[0].emit(entry(target, 1));
  assert.equal(other.style.opacity, '0.2');
  sentinel.disconnect();
  assert.equal(other.style.opacity, '0.8');
  assert.equal(other.style.getPropertyPriority('opacity'), 'important');
});

test('sticky manager observes a separate shrink trigger and restores owned styles', (t) => {
  const child = element();
  const target = element({}, [child]);
  const trigger = element({}, [target]);
  target.style.setProperty('transform', 'translateY(3px)', 'important');
  const { observers, entry, errors } = browser(t, { '.sticky': [target], '.trigger': [trigger] });
  const sentinel = new Sentinel();
  const sticky = stickyManager(sentinel);
  assert.throws(() => sticky('.sticky', { shrink: true }), /separate trigger/);
  assert.throws(() => sticky('.sticky', { shrink: true, trigger: child }), /separate trigger/);
  const stop = sticky('.sticky', { shrink: true, scale: 0.9, trigger: '.trigger' });
  assert.deepEqual([...observers[0].observed], [trigger]);
  observers[0].emit(entry(trigger, 1));
  assert.equal(target.style.transform, 'scale(0.9)');
  assert.match(target.style.boxShadow, /20px/);
  observers[0].emit(entry(trigger, 0));
  assert.equal(target.style.transform, 'translateY(3px)');
  assert.equal(target.style.getPropertyPriority('transform'), 'important');
  observers[0].emit(entry(trigger, 1));
  const replacement = sticky('.sticky', { shadow: false });
  stop();
  assert.equal(target.style.transform, 'translateY(3px)');
  assert.equal(target.style.boxShadow, '');
  assert.deepEqual([...observers[0].observed], [target]);
  replacement();
  sticky('.sticky');
  observers[0].emit(entry(target, 1));
  target.style.setProperty('box-shadow', 'none', 'important');
  sentinel.disconnect();
  assert.equal(target.style.transform, 'translateY(3px)');
  assert.equal(target.style.boxShadow, 'none');
  assert.equal(target.style.getPropertyPriority('box-shadow'), 'important');

  sentinel.watch(target, { reset: () => sentinel.disconnect() });
  sticky('.sticky');
  assert.equal(observers[0].observed.size, 0);
  assert.deepEqual(errors, []);
});

test('counter uses time-based frames and supports negative targets', (t) => {
  const target = element({ 'data-target': '-20' });
  const { observers, entry, nextFrame, pendingFrameCount } = browser(t);
  const sentinel = new Sentinel();
  counterUp(sentinel)(target, 200);
  observers[0].emit(entry(target, 1));
  nextFrame(0);
  nextFrame(100);
  assert.equal(target.textContent, '-10');
  nextFrame(200);
  assert.equal(target.textContent, '-20');
  assert.equal(pendingFrameCount(), 0);
});

test('re-registering a counter cancels its old frames without letting old cleanup cancel the replacement', (t) => {
  const target = element({ 'data-target': '100' });
  const { observers, entry, nextFrame, pendingFrameCount } = browser(t);
  const sentinel = new Sentinel();
  const stopOld = sentinel.plugin(counterUp)(target, 1000);
  observers[0].emit(entry(target, 1));
  nextFrame(0);
  target.setAttribute('data-target', '200');
  const stopNew = sentinel.plugin(counterUp)(target, 100);
  assert.equal(pendingFrameCount(), 0);
  observers[0].emit(entry(target, 1));
  stopOld();
  assert.equal(pendingFrameCount(), 1);
  nextFrame(10);
  nextFrame(110);
  assert.equal(target.textContent, '200');
  nextFrame(1000);
  assert.equal(target.textContent, '200');
  stopNew();
  assert.equal(pendingFrameCount(), 0);
});

test('disconnect cancels counter frames after their one-shot watches have ended', (t) => {
  const first = element({ 'data-target': '20' });
  const second = element({ 'data-target': '40' });
  const { observers, entry, nextFrame, pendingFrameCount } = browser(t);
  const sentinel = new Sentinel();
  const count = sentinel.plugin(counterUp);
  count([first, second], 200);
  observers[0].emit(entry(first, 1), entry(second, 1));
  nextFrame(0);
  nextFrame(100);
  assert.equal(observers[0].observed.size, 0);
  assert.equal(pendingFrameCount(), 2);
  sentinel.disconnect();
  assert.equal(pendingFrameCount(), 0);
  nextFrame(200);
  assert.equal(first.textContent, '10');
  assert.equal(second.textContent, '20');

  const stop = count(first, 200);
  observers[0].emit(entry(first, 1));
  nextFrame(0);
  stop();
  assert.equal(pendingFrameCount(), 0);
});

test('scene cleanup cancels scheduled children without affecting another watch', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const children = [element(), element()];
  const scene = element({}, children);
  const other = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const cancel = sentinel.scene(scene, { children: 'span', addClass: 'ready', stagger: 30 });
  sentinel.watch(other, { addClass: 'visible' });
  observers[0].emit(entry(scene, 1), entry(other, 1));
  cancel();
  t.mock.timers.tick(50);
  assert.ok(children.every((child) => !child.classList.contains('ready')));
  assert.equal(other.classList.contains('visible'), true);
});

test('ended watches release targets held by a retained cleanup handle', (t) => {
  const completed = element();
  const removed = element();
  const replaced = element();
  const released = element();
  const remaining = element();
  const { observers, entry } = browser(t);
  const sentinel = new Sentinel();
  const stop = sentinel.observeOnce([completed, removed, replaced, released, remaining]);
  const [registration] = sentinel.targets.get(completed);
  const { owner } = registration;

  observers[0].emit(entry(completed, 1));
  sentinel.unwatch(removed);
  sentinel.watch(replaced);
  stop.unwatch(released);
  assert.deepEqual([...owner.keys()], [remaining]);

  sentinel.disconnect();
  assert.equal(owner.size, 0);
  stop();
});
