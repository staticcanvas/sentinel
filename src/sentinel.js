/**
 * Observe elements, react to visibility changes, and coordinate scroll effects.
 * @module
 */

/**
 * Resolve a selector once, accept a single element, or iterate a collection of elements.
 * @typedef {string | Element | Iterable<Element> | null | undefined} Targets
 */
/**
 * Handle a target entering or leaving the observation threshold.
 * @typedef {(element: Element, entry: IntersectionObserverEntry) => void} VisibilityCallback
 */
/**
 * Handle the ratio and native entry delivered for each sample.
 * @typedef {(element: Element, ratio: number, entry: IntersectionObserverEntry) => void} ProgressCallback
 */
/**
 * Release target resources when a watch is removed or refreshed.
 * @typedef {(element: Element, reason: 'remove' | 'refresh') => void} WatchResetCallback
 */
/**
 * Identify an observer, watch, or visibility diagnostic event.
 * @typedef {'init' | 'watch' | 'unwatch' | 'refresh' | 'enter' | 'leave' | 'disconnect'} SentinelLogAction
 */
/**
 * Handle diagnostic events and their details for one Sentinel instance.
 * @typedef {(action: SentinelLogAction, message: string, detail: Record<string, boolean | number | number[] | string>) => void} SentinelLogger
 */
/**
 * Install a helper or effect on one Sentinel instance.
 *
 * @template [Result=void]
 * @typedef {(instance: Sentinel) => Result} Plugin
 */
/**
 * Handle for a scheduled visibility transition.
 * @typedef {ReturnType<typeof setTimeout>} PendingTimer
 */
/**
 * Stop all registrations from one watch call, or one target owned by that call.
 * @typedef {(() => void) & { unwatch(element: Element): void }} WatchCleanup
 */
/**
 * Track the options, classes, and pending visibility transition for a watch.
 *
 * @typedef {object} TargetState
 * @property {WatchOptions} opts
 * @property {number} order
 * @property {number} delay
 * @property {string[]} enterClasses
 * @property {string[]} leaveClasses
 * @property {boolean} [visible]
 * @property {boolean} [pendingVisibility]
 * @property {PendingTimer} [timer]
 */
/**
 * Associate a watch state with the cleanup handle that owns it.
 * @typedef {TargetState & { owner: Map<Element, WatchRegistration> }} WatchRegistration
 */
/**
 * Configure the observation area, thresholds, and optional diagnostics.
 *
 * @typedef {object} SentinelOptions
 * @property {number | number[]} [threshold=0.25] Observer threshold or thresholds.
 * @property {Element | Document | null} [root=null] Observer root.
 * @property {string} [rootMargin='0px'] Margin around the observer root.
 * @property {string} [scrollMargin] Margin around nested scroll containers in supporting browsers.
 * @property {boolean} [debug=false] Show a viewport guide line.
 * @property {SentinelLogger} [logger] Receive diagnostic events for this instance.
 */
/**
 * Choose the callbacks and class effects for a visibility registration.
 *
 * @typedef {object} WatchOptions
 * @property {string} [addClass] Class present while visible.
 * @property {string} [inView] Class present while visible.
 * @property {string} [outView] Class present while outside the threshold.
 * @property {boolean} [once] End this watch on the target after its first entry.
 * @property {boolean} [independent=false] Add a separate watch alongside any existing watches. The default replaces the previous default watch.
 * @property {number} [delay] Milliseconds between targets in registration order.
 * @property {VisibilityCallback} [enter] Called on entry.
 * @property {VisibilityCallback} [leave] Called on exit.
 * @property {ProgressCallback} [progress] Called for each observer entry.
 * @property {WatchResetCallback} [reset] Release per-target resources when observation ends or is recreated. A refreshed watch receives a fresh visibility sample.
 */
/**
 * Configure a staggered class change for children of a visible section.
 *
 * @typedef {object} SceneOptions
 * @property {string} [children] Child selector.
 * @property {string} [addClass] Class to add.
 * @property {number} [stagger=100] Milliseconds between children.
 */

/**
 * Legacy spelling of SentinelOptions.
 * @typedef {SentinelOptions} SentinalOptions
 */

/** Watch browser elements with one shared IntersectionObserver. */
export class Sentinel {
  /**
   * Create an observer.
   * @param {SentinelOptions} [options] Browser observer options.
   */
  constructor(options = {}) {
    if (typeof IntersectionObserver !== 'function') {
      throw new Error('Sentinel requires IntersectionObserver in the current environment.');
    }
    this.config = { threshold: 0.25, root: null, rootMargin: '0px', debug: false, ...options };
    /** @private @type {Map<Element, Set<WatchRegistration>>} */
    this.targets = new Map();
    /** @private */
    this.watchOrder = 0;
    /** @private @type {Set<() => void>} */
    this.disconnectCleanups = new Set();
    /** @private @type {HTMLDivElement | undefined} */
    this.overlay = undefined;
    this.observer = this._createObserver(this.config.threshold);
    if (this.config.debug) this.debug();
    if (this.config.logger) {
      this._log('init', 'Created observer', {
        thresholds: [...this.observer.thresholds],
        rootMargin: this.observer.rootMargin,
        hasCustomRoot: this.config.root !== null,
      });
    }
  }

  /**
   * Register targets and return a function that cancels this registration.
   * @param {Targets} selector Elements to watch.
   * @param {WatchOptions} [opts] Visibility behavior.
   * @returns {WatchCleanup} Stop this call's registrations, with an unwatch method for a single owned target.
   */
  watch(selector, opts = {}) {
    const elements = this._resolveElements(selector);
    if (elements.length) {
      const observer = this.observer;
      const queued = observer.takeRecords();
      const lastOrder = this.watchOrder;
      if (queued.length) queueMicrotask(() => this._handle(queued, observer, lastOrder));
    }
    const options = { ...opts };
    const enterClasses =
      [options.addClass, options.inView].filter(Boolean).join(' ').match(/\S+/g) ?? [];
    const leaveClasses = options.outView?.match(/\S+/g) ?? [];
    /** @type {Map<Element, WatchRegistration>} */
    const registrations = new Map();
    elements.forEach((element, index) => {
      const existing = this.targets.get(element);
      /** @type {Set<WatchRegistration>} */
      const states = existing ?? new Set();
      let previous = registrations.get(element);
      if (!previous && !options.independent && existing) {
        for (const candidate of existing) {
          if (!candidate.opts.independent) {
            previous = candidate;
            break;
          }
        }
      }
      /** @type {WatchRegistration} */
      const state = {
        owner: registrations,
        opts: options,
        order: ++this.watchOrder,
        delay: Math.max(0, (options.delay ?? 0) * index),
        enterClasses,
        leaveClasses,
      };
      states.add(state);
      if (!existing) this.targets.set(element, states);
      registrations.set(element, state);
      if (existing) {
        // Observing an already observed element is a no-op. Ask for a fresh sample.
        this.observer.unobserve(element);
      }
      this.observer.observe(element);
      if (previous) this._removeWatch(element, previous);
    });
    /** @param {Element} element Target owned by this watch call. */
    const unwatch = (element) => {
      const state = registrations.get(element);
      if (!state) return;
      this._removeWatch(element, state);
      if (this.config.logger) this._log('unwatch', 'Stopped watch', { watchCount: 1 });
    };
    if (this.config.logger) {
      this._log('watch', 'Registered targets', {
        targetCount: registrations.size,
        independent: options.independent === true,
        once: options.once === true,
      });
    }
    return Object.assign(() => {
      for (const element of registrations.keys()) unwatch(element);
    }, { unwatch });
  }

  /**
   * Register class or callback effects.
   * @param {Targets} selector
   * @param {WatchOptions} [opts]
   * @returns {WatchCleanup}
   */
  toggle(selector, opts = {}) {
    return this.watch(selector, opts);
  }

  /**
   * Register visibility callbacks.
   * @param {Targets} selector
   * @param {WatchOptions} [opts]
   * @returns {WatchCleanup}
   */
  on(selector, opts = {}) {
    return this.watch(selector, opts);
  }

  /**
   * Run a callback on the first entry of each target.
   * @param {Targets} selector
   * @param {VisibilityCallback} callback
   * @returns {WatchCleanup}
   */
  once(selector, callback) {
    return this.observeOnce(selector, { enter: callback });
  }

  /**
   * Observe each target through its first entry.
   * @param {Targets} selector
   * @param {WatchOptions} [opts]
   * @returns {WatchCleanup}
   */
  observeOnce(selector, opts = {}) {
    return this.watch(selector, { ...opts, once: true });
  }

  /**
   * Remove every watch on matching targets and cancel their pending transitions.
   * @param {Targets} selector
   * @returns {void}
   */
  unwatch(selector) {
    for (const element of this._resolveElements(selector)) {
      const states = this.targets.get(element);
      this.targets.delete(element);
      this.observer.unobserve(element);
      for (const state of states ?? []) this._resetTarget(element, state, 'remove');
      if (states && this.config.logger) {
        this._log('unwatch', 'Stopped watches on target', { watchCount: states.size });
      }
    }
  }

  /** Cancel watches and pending instance work, and remove this instance’s debug guide. @returns {void} */
  disconnect() {
    const targets = this.targets;
    const cleanups = this.disconnectCleanups;
    this.targets = new Map();
    this.disconnectCleanups = new Set();
    this.observer.disconnect();
    this.overlay?.remove();
    this.overlay = undefined;
    for (const cleanup of cleanups) this._notify(cleanup);
    cleanups.clear();
    for (const [element, states] of targets) {
      for (const state of states) this._resetTarget(element, state, 'remove');
    }
    if (this.config.logger) {
      this._log('disconnect', 'Disconnected observer', { targetCount: targets.size });
    }
  }

  /** Recreate observation for the currently watched elements. @returns {void} */
  refresh() {
    this._replaceObserver(this.config.threshold);
  }

  /**
   * Add a class to children at intervals on first entry.
   * @param {Targets} selector
   * @param {SceneOptions} [opts]
   * @returns {() => void}
   */
  scene(selector, { children, addClass, stagger = 100 } = {}) {
    if (!children || !addClass) return () => {};
    /** @type {Set<PendingTimer>} */
    const timers = new Set();
    /** @type {(() => void) | undefined} */
    let unregister;
    const cancelTimers = () => {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
      unregister?.();
      unregister = undefined;
    };
    const stop = this.once(selector, (section) => {
      section.querySelectorAll(children).forEach((child, index) => {
        if (!timers.size) unregister = this._onDisconnect(cancelTimers);
        const timer = setTimeout(() => {
          timers.delete(timer);
          if (!timers.size) cancelTimers();
          child.classList.add(addClass);
        }, index * stagger);
        timers.add(timer);
      });
    });
    return () => {
      stop();
      cancelTimers();
    };
  }

  /**
   * Register targets with an interval between transitions.
   * @param {Targets} selector
   * @param {WatchOptions} [opts]
   * @returns {WatchCleanup}
   */
  stagger(selector, opts = {}) {
    return this.watch(selector, opts);
  }

  /**
   * Toggle an animation class or explicit watch effects.
   * @param {Targets} selector
   * @param {string | WatchOptions} animation
   * @param {WatchOptions} [opts]
   * @returns {WatchCleanup}
   */
  reveal(selector, animation, opts = {}) {
    return this.watch(
      selector,
      typeof animation === 'string' ? { addClass: `animate-${animation}`, ...opts } : animation
    );
  }

  /**
   * Apply data-src, data-srcset, or data-bg on first entry.
   * @param {Targets} selector
   * @returns {WatchCleanup}
   */
  lazyLoad(selector) {
    return this.once(selector, (element) => {
      const srcset = element.getAttribute('data-srcset');
      const src = element.getAttribute('data-src');
      const background = element.getAttribute('data-bg');
      if (srcset) element.setAttribute('srcset', srcset);
      if (src) element.setAttribute('src', src);
      if (background && 'style' in element) {
        /** @type {CSSStyleDeclaration} */ (element.style).backgroundImage =
          `url(${JSON.stringify(background)})`;
      }
    });
  }

  /**
   * Set native thresholds and refresh current targets.
   * @param {number | number[]} value
   * @returns {void}
   */
  setThreshold(value) {
    this._replaceObserver(value);
  }

  /**
   * Show or hide this instance’s threshold guide.
   * @param {boolean} [enable=true]
   * @returns {void}
   */
  debug(enable = true) {
    this.config.debug = enable;
    this.overlay?.remove();
    this.overlay = undefined;
    if (!enable) return;
    const overlay = document.createElement('div');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.dataset.sentinelDebug = '';
    Object.assign(overlay.style, {
      position: 'fixed',
      insetInline: '0',
      top: `${100 * (1 - this.observer.thresholds[0])}%`,
      borderTop: '1px dashed #ea580c',
      pointerEvents: 'none',
      zIndex: '9999',
    });
    document.body.append(overlay);
    this.overlay = overlay;
  }

  /**
   * Dispatch a custom document event.
   * @param {string} name
   * @param {unknown} [detail]
   * @returns {void}
   */
  emit(name, detail = {}) {
    document.dispatchEvent(new CustomEvent(name, { detail }));
  }

  /**
   * Install a plugin and return its result, such as a registration helper.
   * @template Result
   * @param {Plugin<Result>} pluginFn Installer for this instance.
   * @returns {Result} Value returned by the installer.
   */
  plugin(pluginFn) {
    if (typeof pluginFn !== 'function') throw new TypeError('A Sentinel plugin must be a function.');
    return pluginFn(this);
  }

  /**
   * Register active effects that can outlive their watch.
   * @private
   * @param {() => void} cleanup Release the active effect.
   * @returns {() => void} Unregister the cleanup when the effect ends.
   */
  _onDisconnect(cleanup) {
    const cleanups = this.disconnectCleanups;
    cleanups.add(cleanup);
    return () => {
      cleanups.delete(cleanup);
    };
  }

  /**
   * @private
   * @param {number | number[]} threshold
   * @returns {IntersectionObserver}
   */
  _createObserver(threshold) {
    const { root, rootMargin, scrollMargin } = this.config;
    /** @type {IntersectionObserverInit} */
    const options = { threshold, root, rootMargin };
    if (scrollMargin !== undefined) options.scrollMargin = scrollMargin;
    const observer = new IntersectionObserver(
      (entries) => {
        this._handle(entries, observer);
      },
      options
    );
    return observer;
  }

  /**
   * @private
   * @param {number | number[]} threshold
   * @returns {void}
   */
  _replaceObserver(threshold) {
    const next = this._createObserver(threshold);
    this.observer.disconnect();
    this.observer = next;
    this.config.threshold = threshold;
    if (this.config.debug) this.debug();
    for (const [element, states] of [...this.targets]) {
      if (this.targets.get(element) !== states) continue;
      next.observe(element);
      for (const state of [...states]) {
        if (this.targets.get(element) !== states || !states.has(state)) continue;
        this._resetTarget(element, state, 'refresh');
        if (this.observer !== next) return;
      }
    }
    if (this.config.logger) {
      this._log('refresh', 'Recreated observer', {
        targetCount: this.targets.size,
        thresholds: [...next.thresholds],
      });
    }
  }

  /**
   * Remove one watch and release the native target when its last watch ends.
   * @private
   * @param {Element} element Target of the watch.
   * @param {WatchRegistration} state Registration to remove.
   * @returns {void}
   */
  _removeWatch(element, state) {
    const states = this.targets.get(element);
    if (!states?.delete(state)) return;
    if (!states.size) {
      this.targets.delete(element);
      this.observer.unobserve(element);
    }
    this._resetTarget(element, state, 'remove');
  }

  /**
   * Release resources held by a watch and reinitialize watches that opt into resets.
   * @private
   * @param {Element} element Target being reset.
   * @param {WatchRegistration} state Registration being reset.
   * @param {'remove' | 'refresh'} reason Why the registration is changing.
   * @returns {void}
   */
  _resetTarget(element, state, reason) {
    clearTimeout(state.timer);
    state.timer = undefined;
    if (reason === 'remove' && state.owner.get(element) === state) {
      state.owner.delete(element);
    }
    const reset = state.opts.reset;
    if (!reset) return;
    state.visible = undefined;
    this._notify(() => reset(element, reason));
  }

  /**
   * @private
   * @param {IntersectionObserverEntry[]} entries
   * @param {IntersectionObserver} observer
   * @param {number} [lastOrder] Include only registrations made before this batch was queued.
   * @returns {void}
   */
  _handle(entries, observer, lastOrder = this.watchOrder) {
    const threshold = observer.thresholds[0];
    for (const entry of entries) {
      if (this.observer !== observer) return;
      const element = entry.target;
      const states = this.targets.get(element);
      if (!states) continue;
      const visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      for (const state of states) {
        if (this.observer !== observer) return;
        if (this.targets.get(element) !== states) break;
        if (state.order > lastOrder) continue;
        this._updateWatch(entry, observer, state, visible);
      }
    }
  }

  /**
   * Apply one observation to a registration that still owns its target.
   * @private
   * @param {IntersectionObserverEntry} entry Native observation sample.
   * @param {IntersectionObserver} observer Observer which delivered the entry.
   * @param {WatchRegistration} state Watch receiving this sample.
   * @param {boolean} visible Whether this sample meets the instance threshold.
   * @returns {void}
   */
  _updateWatch(entry, observer, state, visible) {
    const element = entry.target;
    const { opts, delay } = state;
    const { progress } = opts;
    if (progress) {
      this._notify(() => progress(element, entry.intersectionRatio, entry));
      if (this.observer !== observer || !this.targets.get(element)?.has(state)) return;
    }

    if (state.timer !== undefined && (opts.once || state.pendingVisibility === visible)) return;
    clearTimeout(state.timer);
    state.timer = undefined;
    if (state.visible === visible) return;
    const apply = () => {
      state.timer = undefined;
      state.visible = visible;
      for (const name of state.enterClasses) element.classList.toggle(name, visible);
      for (const name of state.leaveClasses) element.classList.toggle(name, !visible);
      if (opts.once && visible) this._removeWatch(element, state);
      const callback = visible ? opts.enter : opts.leave;
      if (callback) this._notify(() => callback(element, entry));
      if (this.config.logger) {
        this._log(visible ? 'enter' : 'leave', visible ? 'Entered view' : 'Left view', {
          watchId: state.order,
          ratio: entry.intersectionRatio,
          once: opts.once === true,
        });
      }
    };
    // A pending one-shot entry survives later events. Initial exits do not reserve it.
    if (delay && (!opts.once || visible)) {
      state.pendingVisibility = visible;
      state.timer = setTimeout(apply, delay);
    } else apply();
  }

  /**
   * @private
   * @param {Parameters<SentinelLogger>} args Diagnostic event.
   * @returns {void}
   */
  _log(...args) {
    try {
      this.config.logger?.(...args);
    } catch {
      // A diagnostic failure must not interrupt observation or cleanup.
    }
  }

  /**
   * @private
   * @param {() => void} callback
   * @returns {void}
   */
  _notify(callback) {
    try {
      callback();
    } catch (error) {
      // Report application errors without skipping the other targets in this batch.
      if (typeof globalThis.reportError === 'function') globalThis.reportError(error);
      else
        queueMicrotask(() => {
          throw error;
        });
    }
  }

  /**
   * @private
   * @param {Targets} selector
   * @returns {Element[]}
   */
  _resolveElements(selector) {
    if (typeof selector === 'string') return Array.from(document.querySelectorAll(selector));
    const isObject = selector && (typeof selector === 'object' || typeof selector === 'function');
    if (!isObject) return [];
    if ('nodeType' in selector && selector.nodeType === 1)
      return [/** @type {Element} */ (selector)];
    if (!(Symbol.iterator in selector) || typeof selector[Symbol.iterator] !== 'function') return [];
    const elements = [];
    for (const element of selector) {
      if (element?.nodeType === 1) elements.push(element);
    }
    return elements;
  }
}

export { Sentinel as Sentinal };
export default Sentinel;
