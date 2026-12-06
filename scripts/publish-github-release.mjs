/** Publish release assets using the release ID, including for newly created drafts. */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { archiveNames, validateRelease, validateTag } from './validate-release.mjs';
import { loadReleaseNotes } from './release-notes.mjs';
import { generateReleaseMetadata } from './generate-release-metadata.mjs';

/** Resume a draft or update a release, publishing only after every upload succeeds. */
export async function publishGitHubRelease(
  { repository, token, tag, name, version, notes, assets },
  request = fetch
) {
  if (!token) throw new Error('GH_TOKEN is required to publish a release.');
  if (!assets.length) throw new Error('Release assets are required.');
  validateTag(tag, version);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error('Invalid GitHub repository.');
  const base = `https://api.github.com/repos/${repository}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
  };
  async function api(url, method = 'GET', body, binary = false) {
    const response = await request(url, {
      method,
      headers: {
        ...headers,
        ...(body === undefined
          ? {}
          : { 'Content-Type': binary ? 'application/octet-stream' : 'application/json' }),
      },
      ...(body === undefined ? {} : { body: binary ? body : JSON.stringify(body) }),
    });
    if (!response.ok) {
      throw new Error(`GitHub release ${method} ${url} failed: HTTP ${response.status}`);
    }
    return response.status === 204 ? undefined : response.json();
  }

  // Listing releases also finds drafts, which may not be available via tag lookup.
  let release;
  for (let page = 1; ; page++) {
    const releases = await api(`${base}/releases?per_page=100&page=${page}`);
    release = releases.find((entry) => entry.tag_name === tag);
    if (release || releases.length < 100) break;
  }
  if (!release) {
    release = await api(`${base}/releases`, 'POST', {
      tag_name: tag,
      name: `Release ${name} ${version}`,
      body: notes,
      draft: true,
    });
  }
  const existingAssets = [];
  for (let page = 1; ; page++) {
    const batch = await api(`${base}/releases/${release.id}/assets?per_page=100&page=${page}`);
    existingAssets.push(...batch);
    if (batch.length < 100) break;
  }
  const uploadUrl = release.upload_url.replace(/\{.*$/, '');
  for (const asset of assets) {
    const existing = existingAssets.find((entry) => entry.name === asset.name);
    if (
      existing?.state === 'uploaded' &&
      existing.digest === `sha256:${createHash('sha256').update(asset.data).digest('hex')}`
    )
      continue;
    if (existing) await api(`${base}/releases/assets/${existing.id}`, 'DELETE');
    console.log(`Uploading ${asset.name} to release ${release.id}`);
    const uploaded = await api(
      `${uploadUrl}?name=${encodeURIComponent(asset.name)}`,
      'POST',
      asset.data,
      true
    );
    if (uploaded.state !== 'uploaded' || uploaded.size !== asset.data.length) {
      throw new Error(`GitHub did not store the complete asset ${asset.name}.`);
    }
  }
  return api(`${base}/releases/${release.id}`, 'PATCH', {
    draft: false,
    ...(release.draft ? { make_latest: 'true' } : {}),
    name: `Release ${name} ${version}`,
    body: notes,
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const preview = process.argv.includes('--preview');
  const repository = process.env.GITHUB_REPOSITORY || 'staticcanvas/sentinel';
  const tag = process.env.RELEASE_TAG || (preview ? `v${version}-release` : '');
  validateTag(tag, version);
  validateRelease();
  const packageRoot = resolve('dist', name.split('/').pop());
  const bundleRoot = resolve(packageRoot, 'dist');
  const archiveRoot = resolve('dist/release-artifacts');
  const bundles = [
    ...readdirSync(bundleRoot)
      .sort()
      .map((name) => ({ name, data: readFileSync(resolve(bundleRoot, name)) })),
    ...archiveNames(version).map((name) => ({
      name,
      data: readFileSync(resolve(archiveRoot, name)),
    })),
  ];
  const metadata = generateReleaseMetadata({
    repository,
    tag,
    name,
    version,
    assets: bundles,
    template: readFileSync(new URL('../.github/release-body-template.md', import.meta.url), 'utf8'),
    fallbackNotes: loadReleaseNotes(repository),
    packageReadme: readFileSync('README-npm.md', 'utf8'),
  });
  if (preview) {
    const output = resolve('dist/release-preview');
    mkdirSync(output, { recursive: true });
    writeFileSync(resolve(output, 'release-body.md'), metadata.body);
    for (const asset of metadata.assets) {
      writeFileSync(resolve(output, asset.name), asset.data);
    }
    console.log(`Rendered ${metadata.assets.length} release attachments in ${output}.`);
  } else {
    const release = await publishGitHubRelease({
      repository,
      token: process.env.GH_TOKEN,
      tag,
      name,
      version,
      notes: metadata.body,
      assets: metadata.assets,
    });
    console.log(`Published ${release.html_url}`);
  }
}
