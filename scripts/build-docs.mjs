import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const output = resolve(flag('--output') || 'public');
const baseURL =
  flag('--base-url') || process.env.HUGO_BASEURL || 'https://staticcanvas.github.io/sentinal/';
const run = (command, values) => execFileSync(command, values, { stdio: 'inherit' });

if (!args.includes('--skip-library')) {
  run(process.execPath, ['run', 'build']);
}

mkdirSync('docs/data', { recursive: true });
const markdown = readFileSync('CHANGELOG.md', 'utf8').replace(/^# Changelog\s*/, '');
writeFileSync('docs/data/changelog.json', JSON.stringify({ markdown }));
run('hugo', [
  '--source',
  'docs',
  '--destination',
  output,
  '--baseURL',
  baseURL,
  '--minify',
  '--cleanDestinationDir',
]);
cpSync('dist/sentinal/dist', join(output, 'assets/library'), { recursive: true });
cpSync('dist/sentinal/src/plugins', join(output, 'assets/plugins'), {
  recursive: true,
  filter: (source) => !source.endsWith('.d.ts'),
});
const assets = join(output, 'assets');
run(process.execPath, [
  'build',
  'docs/assets/search.mjs',
  '--target=browser',
  '--splitting',
  '--minify',
  '--entry-naming=[name].mjs',
  '--chunk-naming=search-[hash].mjs',
  '--outdir',
  assets,
]);
cpSync('node_modules/@staticcanvas/foxinsearch/LICENSE', join(assets, 'foxinsearch-LICENSE.txt'));
cpSync('node_modules/lunr/LICENSE', join(assets, 'lunr-LICENSE.txt'));
