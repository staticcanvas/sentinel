import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const categories = [
  'Breaking Changes',
  'Feature Additions',
  'Feature Updates',
  'Feature Notes',
  'Notes',
];

export function renderReleaseNotes(log, repository) {
  const sections = new Map(categories.map((name) => [name, []]));
  const records = log.split('\0');
  for (let index = 0; index + 1 < records.length; index += 2) {
    const hash = records[index].trim();
    let entries;
    for (const line of records[index + 1].split(/\r?\n/)) {
      const heading = /^\s*([\w ]+):\s*$/.exec(line)?.[1];
      if (heading) {
        entries = sections.get(heading);
      }
      const item = /^\s*[-*]\s+(.+)/.exec(line)?.[1];
      if (entries && item) {
        entries.push(
          `- ${item} ([${hash.slice(0, 8)}](https://github.com/${repository}/commit/${hash}))`
        );
      }
    }
  }
  return [...sections]
    .filter(([, items]) => items.length)
    .map(([title, items]) => `## ${title}\n\n${items.join('\n')}`)
    .join('\n\n');
}

export function loadReleaseNotes(repository) {
  const log = execFileSync('git', ['log', '--format=%H%x00%b%x00', 'origin/main..HEAD'], {
    encoding: 'utf8',
  });
  return (
    renderReleaseNotes(log, repository) ||
    (existsSync('release-notes.md') ? readFileSync('release-notes.md', 'utf8') : '')
  );
}
