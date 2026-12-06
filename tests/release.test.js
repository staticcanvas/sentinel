import assert from 'node:assert/strict';
import { parseJsrConfig } from '../scripts/parse-jsr-config.mjs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { generateReleaseMetadata } from '../scripts/generate-release-metadata.mjs';
import { publishGitHubRelease } from '../scripts/publish-github-release.mjs';
import { renderReleaseNotes } from '../scripts/release-notes.mjs';
import { validateTag } from '../scripts/validate-release.mjs';

const repository = 'staticcanvas/sentinel';
const tag = 'v0.6.0-release';
const asset = { name: 'sentinel.js', data: Buffer.from('bundle') };
const hash = createHash('sha256').update(asset.data).digest('hex');
const input = {
  repository,
  tag,
  name: '@staticcanvas/sentinel',
  version: '0.6.0',
  token: 'test',
  notes: 'notes',
  assets: [asset],
};
const draft = {
  id: 42,
  tag_name: tag,
  draft: true,
  upload_url: 'https://uploads.github.com/assets{?name,label}',
};

test('reads JSR manifests with comments and trailing commas and rejects invalid syntax', () => {
  const config = parseJsrConfig(`{
    "$schema": "https://jsr.io/schema/config-file.v1.json",
    // Rivet may preserve trailing commas when updating the version.
    "version": "0.7.0",
    "exports": { ".": "./src/sentinel.js", },
  }`);
  assert.equal(config.version, '0.7.0');
  assert.equal(config.exports['.'], './src/sentinel.js');
  assert.throws(() => parseJsrConfig('{"version": }'), /jsr\.jsonc: ValueExpected/);
});

test('accepts historical tags and Rivet tags only for the matching version', () => {
  for (const tag of ['0.6.0', 'v0.6.0', 'v0.6.0-release']) validateTag(tag, '0.6.0');
  validateTag('v0.6.0-release+ci.1', '0.6.0+ci.1');
  for (const tag of ['0.6.1', 'v0.6.0-other', 'v0.6.0-release+ci.1']) {
    assert.throws(() => validateTag(tag, '0.6.0'), /must match/);
  }
});

test('renders categorized commit notes and a verifiable release asset manifest', () => {
  const notes = renderReleaseNotes('abcd1234ef\0\nFeature Additions:\n - new API\n\0', repository);
  assert.match(notes, /new API.*github\.com\/staticcanvas\/sentinel\/commit\/abcd1234ef/);
  const template = '${RELEASE_NOTES}\n${PACKAGE_README}';
  const result = generateReleaseMetadata({
    ...input,
    template,
    fallbackNotes: notes,
    packageReadme: 'Overview',
  });
  assert.ok(result.body.endsWith('Overview'));
  const links = JSON.parse(
    result.assets.find((file) => file.name === 'generic-package-links.json').data
  );
  assert.equal(links[0].checksum, hash);
  assert.equal(
    links[0].download_url,
    `https://github.com/${repository}/releases/download/${tag}/sentinel.js`
  );
  const checksumFile = result.assets.find((file) => file.name === 'SHA256SUMS').data.toString();
  assert.ok(checksumFile.includes(`${hash}  sentinel.js`));
  assert.ok(checksumFile.includes('  release-notes.md'));
  assert.ok(!checksumFile.includes('  SHA256SUMS'));
  assert.match(generateReleaseMetadata({ ...input, template }).body, /No release notes found/);
});

test('uploads to a new draft by ID and publishes only after the upload succeeds', async () => {
  const calls = [];
  const responses = [
    [],
    draft,
    [],
    { state: 'uploaded', size: asset.data.length },
    { draft: false },
  ];
  const request = async (url, options) => {
    calls.push([url, options.method, options.body]);
    return Response.json(responses.shift());
  };
  await publishGitHubRelease(input, request);
  assert.deepEqual(
    calls.map((call) => call[1]),
    ['GET', 'POST', 'GET', 'POST', 'PATCH']
  );
  assert.equal(JSON.parse(calls[1][2]).draft, true);
  assert.match(calls[2][0], /releases\/42\/assets/);
  assert.equal(calls[3][0], 'https://uploads.github.com/assets?name=sentinel.js');
  assert.match(calls[4][0], /releases\/42$/);
  assert.equal(JSON.parse(calls[4][2]).draft, false);
});

test('keeps an existing draft resumable after upload failure and skips verified assets', async () => {
  const methods = [];
  const fail = [Response.json([draft]), Response.json([]), new Response(null, { status: 502 })];
  await assert.rejects(
    publishGitHubRelease(input, async (_url, { method }) => {
      methods.push(method);
      return fail.shift();
    }),
    /HTTP 502/
  );
  assert.deepEqual(methods, ['GET', 'GET', 'POST']);
  methods.length = 0;
  const retry = [[draft], [{ name: asset.name, state: 'uploaded', digest: `sha256:${hash}` }], {}];
  await publishGitHubRelease(input, async (_url, { method }) => {
    methods.push(method);
    return Response.json(retry.shift());
  });
  assert.deepEqual(methods, ['GET', 'GET', 'PATCH']);
});
