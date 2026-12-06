/**
 * Route Sentinel diagnostics through Logcad.
 * @module
 */

/**
 * Handle diagnostic events and their details for one Sentinel instance.
 * @typedef {import('../sentinel.js').SentinelLogger} SentinelLogger
 */

/**
 * Specify the names, colors, and history setting used for Logcad output.
 *
 * @typedef {object} LogcadStyle
 * @property {string} name
 * @property {string} color
 * @property {string} bg
 * @property {string} logname
 * @property {string} logcolor
 * @property {string} logbg
 * @property {boolean} persistHistory
 */

/**
 * The part of the Logcad API required by the adapter.
 * @typedef {{ logd(style: LogcadStyle, action: string, message: string, detail?: unknown, trace?: boolean): void }} LogcadApi
 */

/**
 * Configure the logger label, call stacks, and browser history.
 *
 * @typedef {object} LogcadLoggerOptions
 * @property {string} [label='Sentinel'] Name shown in the console.
 * @property {boolean} [trace=false] Include a call stack.
 * @property {boolean} [persistHistory=false] Store entries and dispatch Logcad's browser debug events.
 */

/**
 * Adapt Logcad's default export or a module namespace containing it.
 * @param {LogcadApi | { default: LogcadApi }} logcad
 * @param {LogcadLoggerOptions} [options]
 * @returns {SentinelLogger}
 */
export function createSentinelLoggerLogcad(
  logcad,
  { label = 'Sentinel', trace = false, persistHistory = false } = {}
) {
  const api = logcad && typeof logcad === 'object' && 'default' in logcad ? logcad.default : logcad;
  if (typeof api?.logd !== 'function') {
    throw new TypeError('A Logcad instance with a logd() method is required.');
  }
  const style = {
    name: label,
    color: '#25150e',
    bg: '#edaa85',
    logname: 'Visibility',
    logcolor: '#edaa85',
    logbg: '#151515',
    persistHistory,
  };
  return (action, message, detail) => api.logd(style, action, message, detail, trace);
}
