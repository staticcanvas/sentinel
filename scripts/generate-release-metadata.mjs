/** Render the original release body and produce downloadable notes and checksums. */
import { createHash } from 'node:crypto';

export function generateReleaseMetadata({
  repository,
  tag,
  name,
  version,
  template,
  fallbackNotes = '',
  packageReadme,
  assets,
}) {
  if (!assets.length) throw new Error('No release bundles found.');
  const projectName = name.split('/').pop();
  const notes = fallbackNotes.trim() ? fallbackNotes.trimEnd() : 'No release notes found.';
  const values = {
    RELEASE_NOTES: notes,
    PACKAGE_README: packageReadme || '',
    PACKAGE_NAME: name,
    PROJECT_NAME: projectName,
    PROJECT_VERSION: version,
  };
  const body = template.replace(/\$\{([A-Z_]+)\}/g, (placeholder, key) => {
    if (!Object.hasOwn(values, key))
      throw new Error(`Unknown release template field: ${placeholder}`);
    return values[key];
  });
  const links = assets.map((asset) => {
    const checksum = createHash('sha256').update(asset.data).digest('hex');
    return {
      file_name: asset.name,
      file_sha256: checksum,
      checksum,
      size: asset.data.length,
      download_url: `https://github.com/${repository}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(asset.name)}`,
    };
  });
  const metadataAssets = [
    {
      name: 'release-notes.md',
      data: Buffer.from(fallbackNotes.trim() ? fallbackNotes : `${notes}\n`),
    },
    {
      name: 'generic-package-links.json',
      data: Buffer.from(`${JSON.stringify(links, null, 2)}\n`),
    },
    {
      name: 'generic-package-checksums.json',
      data: Buffer.from(
        `${JSON.stringify(
          links.map(({ file_name, checksum }) => ({ file_name, checksum })),
          null,
          2
        )}\n`
      ),
    },
  ];
  const allAssets = [...assets, ...metadataAssets];
  const checksums = allAssets
    .map((asset) => `${createHash('sha256').update(asset.data).digest('hex')}  ${asset.name}\n`)
    .join('');
  allAssets.push({ name: 'SHA256SUMS', data: Buffer.from(checksums) });
  return { body, metadataAssets, assets: allAssets };
}
