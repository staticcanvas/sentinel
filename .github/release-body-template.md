# Sentinel ${PROJECT_VERSION}

${RELEASE_NOTES}

${PACKAGE_README}

## Package links

- [npm](https://www.npmjs.com/package/${PACKAGE_NAME}/v/${PROJECT_VERSION})
- [JSR](https://jsr.io/${PACKAGE_NAME}/${PROJECT_VERSION})
- [Documentation](https://staticcanvas.github.io/sentinel/)

## CDN bundles

| Bundle | jsDelivr | Unpkg |
| --- | --- | --- |
| ESM | [sentinel.esm.js](https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.esm.js) | [sentinel.esm.js](https://unpkg.com/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.esm.js) |
| Minified ESM | [sentinel.esm.min.js](https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.esm.min.js) | [sentinel.esm.min.js](https://unpkg.com/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.esm.min.js) |
| UMD | [sentinel.js](https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.js) | [sentinel.js](https://unpkg.com/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.js) |
| Minified UMD | [sentinel.min.js](https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.min.js) | [sentinel.min.js](https://unpkg.com/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.min.js) |

```html
<script src="https://cdn.jsdelivr.net/npm/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.min.js"></script>
<script>
  const observer = new window.sentinel.Sentinel();
</script>
```

```js
import Sentinel from 'https://unpkg.com/${PACKAGE_NAME}@${PROJECT_VERSION}/dist/sentinel.esm.min.js';

const observer = new Sentinel();
```

The attachments include the browser bundles, ESM and CommonJS bundles, source maps, zip and tar.gz archives, and SHA-256 checksums.
