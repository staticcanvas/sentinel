import { execFileSync } from 'node:child_process';
import {
  copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync,
} from 'node:fs';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    publish: { type: 'boolean' },
    'package-dir': { type: 'string' },
    'output-dir': { type: 'string', default: 'dist' },
    'package-manager': { type: 'string' },
    tag: { type: 'string', default: 'latest' },
    help: { type: 'boolean', short: 'h' },
  },
});

if (values.help) {
  console.log(`Usage: node publish-npm-manual.mjs [options]

Run from the repository root. Build and pack the staged npm package.

  --publish                 Publish the packed tarball with your npm login
  --package-dir <path>      Staged package directory (default: dist/<package-name>)
  --output-dir <path>       Write the tarball here (default: dist)
  --package-manager <name>  Build with npm, bun, pnpm, or yarn
  --tag <tag>               npm dist-tag when publishing (default: latest)
  --help                    Show this message`);
  process.exit(0);
}

const readManifest = (directory) => JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
const run = (command, args, options = {}) => execFileSync(command, args, {
  stdio: 'inherit',
  ...options,
});

const root = realpathSync('.');
const source = readManifest(root);
if (!source.name || !source.version || !source.scripts?.build) {
  throw new Error('The repository package.json must define a name, version, and build script.');
}

const manager = values['package-manager'] ?? source.packageManager?.split('@')[0] ?? 'npm';
if (!['npm', 'bun', 'pnpm', 'yarn'].includes(manager)) {
  throw new Error('Select npm, bun, pnpm, or yarn with --package-manager.');
}

const defaultPackageDir = resolve(root, 'dist', source.name.split('/').at(-1));
const requestedPackageDir = resolve(root, values['package-dir'] ?? defaultPackageDir);
run(manager, ['run', 'build']);

const packageDir = realpathSync(requestedPackageDir);
if (packageDir === root) {
  throw new Error('Pass the staged build directory with --package-dir. The repository root is the build input.');
}

const staged = readManifest(packageDir);
const release = `${source.name}@${source.version}`;
if (staged.name !== source.name || staged.version !== source.version || staged.private) {
  throw new Error(`Expected a publishable ${release} manifest in ${packageDir}.`);
}
if (requestedPackageDir === defaultPackageDir && source.scripts['check:package']) {
  run(manager, ['run', 'check:package']);
}

const requestedOutputDir = resolve(root, values['output-dir']);
mkdirSync(requestedOutputDir, { recursive: true });
const outputDir = realpathSync(requestedOutputDir);
const relativeOutputDir = relative(packageDir, outputDir);
if (!relativeOutputDir || (!isAbsolute(relativeOutputDir) && relativeOutputDir.split(sep)[0] !== '..')) {
  throw new Error('Choose an --output-dir outside the staged package directory.');
}

const temporaryDir = mkdtempSync(join(outputDir, '.npm-pack-'));
try {
  const packArgs = ['pack', packageDir, '--ignore-scripts', '--json', '--pack-destination', temporaryDir];
  const packs = JSON.parse(run('npm', packArgs, {
    encoding: 'utf8',
    stdio: ['inherit', 'pipe', 'inherit'],
  }));
  const [archive] = packs;
  if (packs.length !== 1 || archive?.id !== release || !archive.filename ||
      archive.filename !== basename(archive.filename) || !archive.filename.endsWith('.tgz')) {
    throw new Error(`Expected one npm tarball for ${release}.`);
  }

  const packedPath = join(temporaryDir, archive.filename);
  const outputPath = join(outputDir, archive.filename);
  const outputCopy = join(temporaryDir, 'artifact-copy.tgz');
  copyFileSync(packedPath, outputCopy);
  renameSync(outputCopy, outputPath);
  console.log(`Packed ${release} at ${outputPath}`);

  if (values.publish) {
    const registry = 'https://registry.npmjs.org/';
    run('npm', ['whoami', '--registry', registry], { stdio: ['inherit', 'ignore', 'inherit'] });
    run('npm', [
      'publish', packedPath, '--access', 'public', '--tag', values.tag, '--registry', registry, '--ignore-scripts',
    ]);
  }
} finally {
  rmSync(temporaryDir, { recursive: true, force: true });
}
