/**
 * Pause inline video when its observation area or page is no longer visible.
 * @module
 */

/**
 * Choose how inline video responds to page visibility.
 *
 * @typedef {object} PauseMediaOptions
 * @property {boolean} [pauseWhenHidden=true] Pause inline videos when their document becomes hidden.
 */

/**
 * Pause inline video outside the threshold and release its listeners on cleanup.
 *
 * @callback PauseMediaHelper
 * @param {string | HTMLVideoElement | Iterable<HTMLVideoElement>} targets Videos, or a document selector for videos.
 * @param {PauseMediaOptions} [options] Page visibility policy. The instance defines the intersection threshold.
 * @returns {() => void} Stop observation and remove the listeners installed for these targets.
 */

/**
 * Install the experimental inline video helper. It pauses playback and leaves starting and
 * resuming playback to the player or user. Presentation modes reported by the browser
 * are exempt while active.
 *
 * @param {import('../sentinel.js').Sentinel} sentinel Instance providing the observation area.
 * @returns {PauseMediaHelper} Register videos for visibility-based pausing.
 * @example
 * const stop = sentinel.plugin(pauseMedia)('video[data-inline]');
 */
export function pauseMedia(sentinel) {
  /**
   * @typedef {HTMLVideoElement & {
   *   webkitPresentationMode?: string,
   *   webkitDisplayingFullscreen?: boolean
   * }} PresentedVideo
   */

  /** @type {PauseMediaHelper} */
  return (targets, { pauseWhenHidden = true } = {}) => {
    /** @type {Map<Element, { inside: boolean, listeners: AbortController }>} */
    const videos = new Map();

    /**
     * Set the target's known visibility and install its presentation listeners on first sample.
     * @param {Element} element Observed element.
     * @param {boolean} inside Whether it meets the instance threshold.
     * @returns {void}
     */
    function setVisibility(element, inside) {
      if (element.localName !== 'video' || !('pause' in element) || typeof element.pause !== 'function') return;
      const video = /** @type {PresentedVideo} */ (element);
      const doc = video.ownerDocument;

      /** @returns {void} */
      function pauseIfNeeded() {
        const state = videos.get(video);
        if (!state || video.paused || (state.inside && !(pauseWhenHidden && doc.hidden))) return;
        const root = /** @type {Document | ShadowRoot} */ (video.getRootNode());
        if (
          doc.pictureInPictureElement === video ||
          root.pictureInPictureElement === video ||
          doc.fullscreenElement?.contains(video) ||
          root.fullscreenElement?.contains(video) ||
          video.webkitPresentationMode === 'picture-in-picture' ||
          video.webkitPresentationMode === 'fullscreen' ||
          video.webkitDisplayingFullscreen
        ) return;
        video.pause();
      }

      const current = videos.get(video);
      if (current) {
        current.inside = inside;
      } else {
        const listeners = new AbortController();
        const options = { signal: listeners.signal };
        videos.set(video, { inside, listeners });
        video.addEventListener('playing', pauseIfNeeded, options);
        video.addEventListener('leavepictureinpicture', pauseIfNeeded, options);
        video.addEventListener('webkitpresentationmodechanged', pauseIfNeeded, options);
        video.addEventListener('webkitendfullscreen', pauseIfNeeded, options);
        doc.addEventListener('fullscreenchange', pauseIfNeeded, options);
        if (pauseWhenHidden) doc.addEventListener('visibilitychange', pauseIfNeeded, options);
      }
      pauseIfNeeded();
    }

    return sentinel.watch(targets, {
      enter: (element) => setVisibility(element, true),
      leave: (element) => setVisibility(element, false),
      reset(element, reason) {
        if (reason === 'remove') {
          videos.get(element)?.listeners.abort();
          videos.delete(element);
        }
      },
    });
  };
}
