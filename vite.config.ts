import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const rootDir = typeof import.meta.dirname === 'string' ? import.meta.dirname : process.cwd();

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and also mirrors the compiled bundle into
      // gh-bundle/ and docs/ so GitHub Pages works out-of-the-box whether configured
      // to serve from main/(root), main/docs, or GitHub Actions.
      {
        name: 'copy-unbundled-src-assets-and-gh-pages-bundle',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          try {
            const builtAssetsDir = path.resolve(distDir, 'assets');
            if (fs.existsSync(builtAssetsDir)) {
              const files = fs.readdirSync(builtAssetsDir);
              const jsFile = files.find((f) => f.endsWith('.js'));
              const cssFile = files.find((f) => f.endsWith('.css'));

              const ghBundleRoot = path.resolve(rootDir, 'gh-bundle');
              fs.mkdirSync(ghBundleRoot, {recursive: true});

              if (jsFile) {
                fs.copyFileSync(
                  path.resolve(builtAssetsDir, jsFile),
                  path.resolve(ghBundleRoot, 'app.js')
                );
              }
              if (cssFile) {
                fs.copyFileSync(
                  path.resolve(builtAssetsDir, cssFile),
                  path.resolve(ghBundleRoot, 'app.css')
                );
              }
            }

            // Also mirror public/assets into root /assets so raw main/(root) GitHub Pages resolves ./assets/...
            const publicAssetsDir = path.resolve(rootDir, 'public/assets');
            const rootAssetsDir = path.resolve(rootDir, 'assets');
            if (fs.existsSync(publicAssetsDir)) {
              fs.cpSync(publicAssetsDir, rootAssetsDir, {recursive: true, force: true});
            }

            // Also mirror dist/ into docs/ for GitHub Pages "/docs" branch setting
            const docsDir = path.resolve(rootDir, 'docs');
            if (fs.existsSync(distDir)) {
              fs.rmSync(docsDir, {recursive: true, force: true});
              fs.cpSync(distDir, docsDir, {recursive: true, force: true});
              const docsIndex = path.resolve(docsDir, 'index.html');
              if (fs.existsSync(docsIndex)) {
                fs.copyFileSync(docsIndex, path.resolve(docsDir, '404.html'));
              }
              fs.writeFileSync(path.resolve(docsDir, '.nojekyll'), '');
            }
          } catch {
            // ignore post-build mirror errors
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
