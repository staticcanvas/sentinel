/**
 * Buffer first intersections and deliver bounded batches.
 * @module
 */

/**
 * Set the callback, maximum batch size, and delay.
 *
 * @typedef {object} ExposureBatchOptions
 * @property {(entries: readonly IntersectionObserverEntry[]) => void} onBatch Receives a batch in arrival order.
 * @property {number} [maxSize=20] Maximum entries in a batch.
 * @property {number} [delay=500] Maximum wait in milliseconds for a partial batch.
 */

/**
 * Flush or discard scheduled exposure entries.
 *
 * @typedef {object} ExposureBatchController
 * @property {() => void} flush Deliver the pending entries immediately.
 * @property {() => void} stop Stop observation and discard pending entries.
 */

/**
 * Collect first entries and deliver them in bounded batches.
 * @typedef {(targets: import('../sentinel.js').Targets, options: ExposureBatchOptions) => ExposureBatchController} ExposureBatchHelper
 */

/**
 * Install a helper that batches first intersections.
 * @param {import('../sentinel.js').Sentinel} observer
 * @returns {ExposureBatchHelper}
 */
export function exposureBatch(observer) {
  return (targets, { onBatch, maxSize = 20, delay = 500 }) => {
    if (typeof onBatch !== 'function') throw new TypeError('ExposureBatch requires an onBatch callback.');
    if (!Number.isSafeInteger(maxSize) || maxSize < 1 || !Number.isInteger(delay) || delay < 0 || delay > 2_147_483_647) {
      throw new RangeError('ExposureBatch requires a positive maxSize and a valid timeout delay.');
    }
    /** @type {IntersectionObserverEntry[]} */
    let buffered = [];
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    /** @type {(() => void) | undefined} */
    let unregister;
    const release = observer.observeOnce(targets, {
      independent: true,
      enter(_target, entry) {
        unregister ??= observer['_onDisconnect'](stop);
        buffered.push(entry);
        if (buffered.length >= maxSize) flush();
        else timer ??= setTimeout(flush, delay);
      },
    });

    function take() {
      clearTimeout(timer);
      timer = undefined;
      unregister?.();
      unregister = undefined;
      const entries = buffered;
      buffered = [];
      return entries;
    }

    function flush() {
      const entries = take();
      if (entries.length) observer['_notify'](() => onBatch(entries));
    }

    function stop() {
      release();
      take();
    }

    return { flush, stop };
  };
}
