/** Check that registries receive the staged package and its intended README. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { pathToFileURL } from 'node:url';

/** Reject root publication, stale artifacts, and the repository README. */
export function validateStagedReadme(projectRoot, packageRoot) {
  if (resolve(projectRoot) === resolve(packageRoot)) {
    throw new Error(
      'Run publishing checks against the staged package in dist/sentinel.'
    );
  }
  const source = JSON.parse(readFileSync(resolve(projectRoot, 'package.json'), 'utf8'));
  const staged = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'));
  if (source.name !== staged.name || source.version !== staged.version) {
    throw new Error(
      `Staged package ${staged.name}@${staged.version} does not match ${source.name}@${source.version}; rebuild first.`
    );
  }
  const expected = readFileSync(resolve(projectRoot, 'README-npm.md'));
  const actual = readFileSync(resolve(packageRoot, 'README.md'));
  if (!expected.length || !actual.equals(expected)) {
    throw new Error('Staged README.md must match the nonempty root README-npm.md for npm and JSR.');
  }
  for (const file of ['README.md', 'README-npm.md']) {
    const readme = readFileSync(resolve(projectRoot, file), 'utf8');
    if (
      /gitlab\.com\/staticcanvas\/sentin[ae]l|staticcanvas\.gitlab\.io\/sentin[ae]l|codecov\.io\/gl\/staticcanvas\/sentin[ae]l|img\.shields\.io\/gitlab\//.test(
        readme
      )
    ) {
      throw new Error(
        `${file} contains GitLab links. Preserve the GitHub headers during release preparation.`
      );
    }
  }
  return staged;
}

/** Check the tarball file listing, including every declared public entrypoint. */
export function validatePackedFiles(manifest, paths) {
  const packedPaths = new Set(paths);
  const required = new Set(['README.md', 'package.json', 'LICENSE']);
  const visit = (value) => {
    if (typeof value === 'string' && value.startsWith('./')) required.add(value.slice(2));
    else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  };
  for (const field of ['main', 'module', 'browser', 'types', 'exports']) visit(manifest[field]);
  const missing = [...required].filter((path) => !packedPaths.has(path));
  if (missing.length) {
    throw new Error(`npm package is missing required files at package root: ${missing.join(', ')}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const projectRoot = resolve(import.meta.dirname, '..');
  const packageRoot = resolve(process.argv[2] || 'dist/sentinel');
  const manifest = validateStagedReadme(projectRoot, packageRoot);
  const temporary = mkdtempSync(join(tmpdir(), 'sentinel-pack-check-'));
  const run = (command, args, cwd = packageRoot) => {
    const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
    if (result.error) throw result.error;
    if (result.status !== 0)
      throw new Error(`${command} failed: ${result.stderr || result.stdout}`);
    return result.stdout;
  };

  try {
    const tarball = join(temporary, 'sentinel.tgz');
    run(process.execPath, [
      'pm',
      'pack',
      '--ignore-scripts',
      '--filename',
      tarball,
    ]);
    const files = run('tar', ['-tzf', tarball])
      .trimEnd()
      .split('\n')
      .filter((entry) => entry.startsWith('package/'))
      .map((entry) => entry.slice('package/'.length));
    validatePackedFiles(manifest, files);
    const readme = spawnSync('tar', ['-xOf', tarball, 'package/README.md']);
    if (readme.error) throw readme.error;
    if (readme.status !== 0 || !readme.stdout.equals(readFileSync('README-npm.md'))) {
      throw new Error('Packaged README.md must match README-npm.md byte for byte.');
    }

    run('tar', ['-xf', tarball, '-C', temporary]);
    const extracted = join(temporary, 'package');
    const checkAPI = `
      if (typeof api.Sentinel !== 'function' || api.default !== api.Sentinel || api.Sentinal !== api.Sentinel) {
        throw new Error('Missing or inconsistent Sentinel exports.');
      }
    `;
    run(
      'node',
      [
        '--input-type=module',
        '-e',
        `
      import * as api from '${manifest.name}';
      import { createSentinelLoggerLogcad } from '${manifest.name}/adapters/logcad';
      import * as stablePlugins from '${manifest.name}/plugins';
      import * as extraPlugins from '${manifest.name}/plugins/extra';
      import { dwell as directDwell } from '${manifest.name}/plugins/dwell';
      import { loadMore as directLoadMore } from '${manifest.name}/plugins/extra/load-more';
      import { pauseMedia as directPauseMedia } from '${manifest.name}/plugins/extra/pause-media';
      ${checkAPI}
      if (typeof createSentinelLoggerLogcad({ logd() {} }) !== 'function' ||
          'createSentinelLoggerLogcad' in api) {
        throw new Error('Logcad adapter must load independently of Logcad and the core entrypoint.');
      }
      const stableNames = ['waypoints', 'counterUp', 'dwell', 'spotlight', 'stickyManager', 'scrollSync',
        'visibilityStore', 'visibleTime', 'viewTask', 'lazySources', 'hysteresis'];
      const extraNames = ['loadMore', 'pauseMedia', 'liveTargets', 'pauseAnimations', 'viewBudget',
        'exposureBatch', 'activeItem'];
      if (!stableNames.every((name) => typeof stablePlugins[name] === 'function')) {
        throw new Error('Missing plugin exports.');
      }
      if (!extraNames.every((name) => typeof extraPlugins[name] === 'function')) {
        throw new Error('Missing extra plugin exports.');
      }
      if (stablePlugins.dwell !== directDwell) throw new Error('Dwell entrypoints must expose the same installer.');
      if (extraPlugins.loadMore !== directLoadMore || extraPlugins.pauseMedia !== directPauseMedia) {
        throw new Error('Extra plugin entrypoints must expose the same installers.');
      }
      if (extraNames.some((name) => name in stablePlugins) ||
          [...stableNames, ...extraNames].some((name) => name in api)) {
        throw new Error('Extra installers must remain opt-in through their own entrypoints.');
      }
    `,
      ],
      extracted
    );
    run('node', ['-e', `const api = require('${manifest.name}'); ${checkAPI}`], extracted);
    writeFileSync(
      join(extracted, 'consumer.mts'),
      `
      import Sentinel, { type WatchCleanup, type WatchOptions } from '${manifest.name}';
      import { createSentinelLoggerLogcad, type LogcadLoggerOptions } from '${manifest.name}/adapters/logcad';
      import { scrollSync, visibilityStore, visibleTime, viewTask, lazySources, hysteresis, waypoints } from '${manifest.name}/plugins';
      import { liveTargets, pauseAnimations, viewBudget, exposureBatch, activeItem } from '${manifest.name}/plugins/extra';
      import { dwell, type DwellHelper, type DwellOptions } from '${manifest.name}/plugins/dwell';
      import { loadMore, type LoadMoreController, type LoadMoreOptions } from '${manifest.name}/plugins/extra/load-more';
      import { pauseMedia, type PauseMediaOptions } from '${manifest.name}/plugins/extra/pause-media';
      const options: WatchOptions = { enter(element, entry) { element.classList.toggle('visible', entry.isIntersecting); } };
      const loggerOptions: LogcadLoggerOptions = { label: 'Cards', persistHistory: false };
      const logger = createSentinelLoggerLogcad({ logd(_style, action) { action.toUpperCase(); } }, loggerOptions);
      const observer = new Sentinel({ threshold: [0.25, 0.75], scrollMargin: '12px', logger });
      observer.watch('.card', options)();
      const release: WatchCleanup = observer.watch(document.body, { independent: true, ...options });
      release.unwatch(document.body);
      release();
      observer.plugin(scrollSync)('.card', { target: '#progress', update(ratio) { ratio.toFixed(2); } })();
      const trackDwell: DwellHelper = observer.plugin(dwell);
      const dwellOptions: DwellOptions = {
        duration: 750,
        onDwell(element, entry) {
          element.classList.toggle('seen', entry.isIntersecting);
        },
      };
      trackDwell('.card', dwellOptions)();
      // @ts-expect-error duration uses milliseconds, not CSS time strings
      trackDwell('.card', { duration: '750ms', onDwell() {} });
      const paginationOptions: LoadMoreOptions = {
        async loadPage(signal) { return (await fetch('/feed', { signal })).ok; },
        onError(error) { console.error(error); },
      };
      const pager: LoadMoreController = observer.plugin(loadMore)(document.body, paginationOptions);
      void pager.load();
      pager.stop();
      const mediaOptions: PauseMediaOptions = { pauseWhenHidden: false };
      observer.plugin(pauseMedia)(document.querySelectorAll('video'), mediaOptions)();
      const node = document.body;
      observer.plugin(visibilityStore)(node).getSnapshot()[0]?.classList.add('visible');
      observer.plugin(visibleTime)(node).getMilliseconds(node).toFixed(0);
      observer.plugin(viewTask)(node, { run(element, signal) { if (!signal.aborted) element.removeAttribute('hidden'); } })();
      observer.plugin(lazySources)('picture').unwatch(node);
      observer.plugin(hysteresis)(node, { enterRatio: 0.75, exitRatio: 0.25 })();
      observer.plugin(waypoints)(node, { selection: 'first-visible', ariaCurrent: true }).unwatch(node);
      observer.plugin(liveTargets)(node, '.card', {
        getKey(element) { return element.getAttribute('data-record-id'); },
        enter(element) { element.classList.add('visible'); },
      })();
      observer.plugin(pauseAnimations)(node)();
      observer.plugin(viewBudget)(node, { run(_element, signal) { signal.throwIfAborted(); } })();
      observer.plugin(exposureBatch)(node, { onBatch(entries) { entries[0]?.intersectionRatio.toFixed(2); } }).flush();
      observer.plugin(activeItem)(node, (current) => current?.classList.add('active')).stop();
    `
    );
    writeFileSync(
      join(extracted, 'consumer.cts'),
      `
      import sentinel = require('${manifest.name}');
      const observer = new sentinel.Sentinel();
      observer.once('.card', (element) => element.classList.add('seen'));
    `
    );
    run(
      process.execPath,
      [
        join(projectRoot, 'node_modules/typescript/bin/tsc'),
        '--noEmit',
        '--strict',
        '--module',
        'NodeNext',
        'consumer.mts',
        'consumer.cts',
      ],
      extracted
    );
    for (const file of ['sentinel.js', 'sentinel.min.js']) {
      const browser = {};
      browser.window = browser;
      runInNewContext(readFileSync(join(extracted, 'dist', file), 'utf8'), browser);
      if (
        typeof browser.sentinel?.Sentinel !== 'function' ||
        browser.sentinel.default !== browser.sentinel.Sentinel ||
        browser.sentinel.Sentinal !== browser.sentinel.Sentinel
      ) {
        throw new Error(`Missing browser constructor in ${file}.`);
      }
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  console.log(
    `Packed README, entrypoints, ESM, CommonJS and UMD exports verified: ${manifest.name}@${manifest.version}`
  );
}
