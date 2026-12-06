import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import terser from '@rollup/plugin-terser';
import { defineConfig, normalizePath, version as viteVersion } from 'vite';
import dts from 'vite-plugin-dts';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const name = pkg.name.split('/').pop();
const packageRoot = join('dist', name);
const bundleRoot = join(packageRoot, 'dist');
const sources = [
  'sentinal.js',
  'sentinel.js',
  'adapters/logcad.js',
  'plugins/inline-style.js',
  'plugins/plugins.js',
  'plugins/plugin_hysteresis.js',
  'plugins/plugin_lazy-sources.js',
  'plugins/plugin_view-task.js',
  'plugins/plugin_visible-time.js',
  'plugins/plugin_visibility-store.js',
  'plugins/extra.js',
  'plugins/plugin_active-item.js',
  'plugins/plugin_exposure-batch.js',
  'plugins/plugin_view-budget.js',
  'plugins/plugin_pause-animations.js',
  'plugins/plugin_live-targets.js',
  'plugins/plugin_analytics.js',
  'plugins/plugin_dwell.js',
  'plugins/plugin_load-more.js',
  'plugins/plugin_pause-media.js',
  'plugins/plugin_scrollSync.js',
  'plugins/plugin_spotlight.js',
  'plugins/plugin_sticky-manager.js',
  'plugins/plugin_waypoints.js',
];
const banner = `/**
 * ${name} v${pkg.version}
 * ${pkg.description}
 * @Author ${pkg.author.name}
 * @License ${pkg.license}
 * @Homepage ${pkg.homepage}
 * @CompiledWith Vite v${viteVersion}
 * @Repository ${pkg.repository.url.replace(/^git\+/, '')}
 */`;

const bundle = (format, suffix, minified = false) => ({
  format,
  name,
  entryFileNames: `${name}${suffix}`,
  exports: 'named',
  plugins: [
    terser({
      compress: minified,
      mangle: minified,
      format: { beautify: !minified, comments: false, preamble: banner },
    }),
  ],
});

export default defineConfig({
  publicDir: false,
  build: {
    outDir: bundleRoot,
    emptyOutDir: true,
    sourcemap: true,
    target: 'es2015',
    minify: false,
    lib: { entry: `src/${name}.js`, name },
    rollupOptions: {
      output: [
        bundle('umd', '.js'),
        bundle('umd', '.min.js', true),
        bundle('es', '.esm.js'),
        bundle('es', '.esm.min.js', true),
        bundle('cjs', '.cjs'),
      ],
    },
  },
  plugins: [
    dts({
      outDir: join(packageRoot, 'src'),
      tsconfigPath: './tsconfig.json',
      beforeWriteFile(path, content) {
        const sourcePath = normalizePath(relative(resolve(packageRoot, 'src'), path))
          .replace(/\.d\.ts$/, '.js');
        if (!sources.includes(sourcePath)) return;
        const source = readFileSync(join('src', sourcePath), 'utf8');
        const moduleDoc = source.match(/^\s*(\/\*\*[\s\S]*?\*\/)/)?.[1];
        // JSR follows @ts-self-types. TypeScript can drop the header when emitting declarations.
        if (moduleDoc && /^\s*\*\s+@module\b/m.test(moduleDoc) && !content.trimStart().startsWith(moduleDoc)) {
          return { content: `${moduleDoc}\n\n${content}` };
        }
      },
      afterBuild(emittedFiles) {
        const declarationPath = normalizePath(resolve(packageRoot, 'src', `${name}.d.ts`));
        for (const source of sources) {
          const path = normalizePath(resolve(packageRoot, 'src', source.replace(/\.js$/, '.d.ts')));
          if (!emittedFiles.has(path)) throw new Error(`Expected a fresh declaration at ${path}.`);
        }
        const declaration = emittedFiles.get(declarationPath);
        writeFileSync(join(packageRoot, 'src', `${name}.d.cts`), declaration);
      },
    }),
    {
      name: 'stage-package',
      writeBundle() {
        mkdirSync(join(packageRoot, 'src'), { recursive: true });
        copyFileSync('README-npm.md', join(packageRoot, 'README.md'));
        copyFileSync('LICENSE', join(packageRoot, 'LICENSE'));
        copyFileSync('jsr.jsonc', join(packageRoot, 'jsr.jsonc'));
        mkdirSync(join(packageRoot, 'src', 'plugins'), { recursive: true });
        mkdirSync(join(packageRoot, 'src', 'adapters'), { recursive: true });
        for (const file of sources) {
          const declaration = file.split('/').pop().replace(/\.js$/, '.d.ts');
          const source = readFileSync(join('src', file), 'utf8');
          writeFileSync(
            join(packageRoot, 'src', file),
            `// @ts-self-types="./${declaration}"\n${source}`
          );
        }
        const { scripts: _scripts, devDependencies: _devDeps, packageManager: _pm, ...manifest } = pkg;
        manifest.files = ['dist', 'src'];
        writeFileSync(join(packageRoot, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
      },
    },
  ],
});
