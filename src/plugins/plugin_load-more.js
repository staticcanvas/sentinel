/**
 * Coordinate loading additional pages when a marker enters view.
 * @module
 */

/**
 * Provide the page loader and error handling for a feed.
 *
 * @typedef {object} LoadMoreOptions
 * @property {(signal: AbortSignal) => boolean | Promise<boolean>} loadPage Load and render one page. Return true if more pages remain or false if the feed is exhausted. Honor the signal before committing results.
 * @property {(error: unknown) => void} onError Present a load error. The application can retry using the controller.
 */

/**
 * Load the next page manually or stop automatic pagination.
 *
 * @typedef {object} LoadMoreController
 * @property {() => Promise<void>} load Load one page manually or join the current load. Calls after exhaustion or cleanup resolve without loading.
 * @property {() => void} stop Remove the marker watch and abort any pending load.
 */

/**
 * Register a pagination marker and return its controller.
 *
 * @callback LoadMoreHelper
 * @param {Element} marker Element after the current results.
 * @param {LoadMoreOptions} options Page loader and error handler.
 * @returns {LoadMoreController} Controls for a manual fallback button and teardown.
 * @throws {TypeError} The marker, page loader, or error handler is missing or invalid.
 */

/**
 * Install the experimental pagination helper. Each marker entry requests at most one page.
 * A visible marker can load another page through the controller's manual fallback.
 *
 * @param {import('../sentinel.js').Sentinel} sentinel Instance providing the observation area.
 * @returns {LoadMoreHelper} Register a pagination marker for a feed.
 * @example
 * const pager = sentinel.plugin(loadMore)(marker, {
 *   loadPage: (signal) => appendNextPage({ signal }),
 *   onError: (error) => showRetryMessage(error),
 * });
 * loadButton.addEventListener('click', pager.load);
 */
export function loadMore(sentinel) {
  /** @type {LoadMoreHelper} */
  return (marker, { loadPage, onError }) => {
    if (marker?.nodeType !== 1 || typeof loadPage !== 'function' || typeof onError !== 'function') {
      throw new TypeError('Load more requires a marker element, loadPage, and onError.');
    }

    let active = true;
    let inside = false;
    /** @type {AbortController | undefined} */
    let controller;
    /** @type {Promise<void> | undefined} */
    let pending;

    /** @returns {Promise<void>} The running load or a resolved promise after cleanup. */
    function load() {
      if (!active) return Promise.resolve();
      if (pending) return pending;

      const request = new AbortController();
      controller = request;
      pending = Promise.resolve()
        .then(async () => {
          if (request.signal.aborted) return;
          try {
            const hasMore = await loadPage(request.signal);
            if (hasMore === false && !request.signal.aborted) {
              controller = undefined;
              stop();
            }
          } catch (error) {
            if (!request.signal.aborted) onError(error);
          }
        })
        .finally(() => {
          pending = undefined;
          controller = undefined;
        });
      return pending;
    }

    const stop = sentinel.watch(marker, {
      enter() {
        if (inside) return;
        inside = true;
        void load().catch((error) => {
          queueMicrotask(() => { throw error; });
        });
      },
      leave() {
        inside = false;
      },
      reset(_element, reason) {
        if (reason === 'remove') {
          active = false;
          controller?.abort();
        }
      },
    });
    return { load, stop };
  };
}
