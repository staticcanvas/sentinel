/**
 * @fileoverview Runs JSR's publish dry-run against an isolated release artifact.
 * @module scripts/check-jsr-package
 */

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseJsrConfig } from './parse-jsr-config.mjs';

const projectRoot = resolve(import.meta.dirname, '..');
const packageName = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'))
  .name.split('/')
  .pop();
const sourceRoot = resolve(projectRoot, process.argv[2] || `dist/${packageName}`);
const jsrCli = join(projectRoot, 'node_modules/jsr/dist/bin.js');

if (!existsSync(sourceRoot)) {
  throw new Error(`JSR package directory does not exist: ${sourceRoot}`);
}
if (!existsSync(join(sourceRoot, 'jsr.json')) && !existsSync(join(sourceRoot, 'jsr.jsonc'))) {
  throw new Error(`JSR package directory has no jsr.json or jsr.jsonc: ${sourceRoot}`);
}
if (!existsSync(jsrCli)) {
  throw new Error(`Pinned JSR CLI is not installed: ${jsrCli}`);
}

const cleanRoom = mkdtempSync(join(tmpdir(), 'sentinel-jsr-check-'));
const isolatedPackage = join(cleanRoom, basename(sourceRoot));
const denoCache = join(cleanRoom, '.deno-cache');

/** Finds the Deno executable downloaded by the pinned JSR CLI. */
function findManagedDeno() {
  if (process.env.DENO_BIN_PATH) return process.env.DENO_BIN_PATH;

  const downloadRoot = join(projectRoot, 'node_modules', 'jsr', '.download');
  if (!existsSync(downloadRoot)) return null;

  const executableName = process.platform === 'win32' ? 'deno.exe' : 'deno';
  const pending = [downloadRoot];
  while (pending.length) {
    const directory = pending.pop();
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) pending.push(path);
      else if (entry.isFile() && entry.name === executableName) return path;
    }
  }
  return null;
}

try {
  cpSync(sourceRoot, isolatedPackage, { recursive: true });
  console.log(`Checking JSR package in isolated directory: ${isolatedPackage}`);

  const result = spawnSync(process.execPath, [jsrCli, 'publish', '--dry-run', '--allow-dirty'], {
    cwd: isolatedPackage,
    encoding: 'utf8',
    env: { ...process.env, DENO_DIR: denoCache },
  });

  if (result.error) throw result.error;
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  if (result.status !== 0) {
    throw new Error(`JSR clean-room publish check failed with exit code ${result.status}.`);
  }

  const readme = pathToFileURL(join(isolatedPackage, 'README.md')).href;
  const output = result.stdout + '\n' + result.stderr;
  if (!output.split('\n').some((line) => line.trimStart().startsWith(`${readme} (`))) {
    throw new Error('JSR dry run did not include the registry README.');
  }

  // `deno publish --dry-run` currently stops before the registry's documentation-generation
  // pass. Run the same documentation parser explicitly in the isolated package so undeclared
  // type-only dependencies cannot pass validation and then fail after upload.
  const denoBin = findManagedDeno();
  if (!denoBin) {
    throw new Error('Could not locate the Deno binary managed by the pinned JSR CLI.');
  }
  const jsrManifestPath = existsSync(join(isolatedPackage, 'jsr.json'))
    ? join(isolatedPackage, 'jsr.json')
    : join(isolatedPackage, 'jsr.jsonc');
  const manifestName = basename(jsrManifestPath);
  const { exports } = parseJsrConfig(readFileSync(jsrManifestPath, 'utf8'), manifestName);
  const entrypoints = Object.entries(typeof exports === 'string' ? { '.': exports } : exports ?? {});
  if (!entrypoints.length) {
    throw new Error(`Could not find any JSR entrypoints in ${basename(jsrManifestPath)}.`);
  }

  const missing = [];
  let symbolCount = 0;
  for (const [name, entrypoint] of entrypoints) {
    const docsResult = spawnSync(denoBin, ['doc', '--json', entrypoint], {
      cwd: isolatedPackage,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      env: { ...process.env, DENO_DIR: denoCache },
    });
    if (docsResult.error) throw docsResult.error;
    if (docsResult.status !== 0) {
      throw new Error(`JSR documentation generation failed for ${name} (exit ${docsResult.status}).`);
    }
    const docs = JSON.parse(docsResult.stdout);
    const nodes = Array.isArray(docs) ? docs : docs.nodes;
    if (!nodes.some((node) => node.kind === 'moduleDoc' && node.jsDoc?.doc?.trim())) {
      missing.push(`${name}: module documentation`);
    }
    for (const node of nodes) {
      if (node.kind === 'moduleDoc' || node.kind === 'import') continue;
      symbolCount++;
      if (!node.jsDoc?.doc?.trim()) missing.push(`${name}: ${node.name}`);
    }
  }
  if (missing.length) throw new Error(`Missing JSR documentation:\n${missing.join('\n')}`);
  console.log(`Documented ${entrypoints.length} JSR entrypoints and ${symbolCount} exported symbol listings.`);
} finally {
  rmSync(cleanRoom, { recursive: true, force: true });
}

console.log('JSR clean-room publish and documentation checks passed.');
