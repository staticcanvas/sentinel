import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { archiveNames } from './validate-release.mjs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const output = resolve('dist/release-artifacts');
const [zip, tarball] = archiveNames(version).map((file) => resolve(output, file));
const options = { cwd: 'dist/sentinel', stdio: 'inherit' };
mkdirSync(output, { recursive: true });
rmSync(zip, { force: true });
execFileSync('zip', ['-Xqr', zip, 'dist'], options);
execFileSync('tar', ['-czf', tarball, 'dist'], options);
console.log(`Created ${zip} and ${tarball}.`);
