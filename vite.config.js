import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function injectSwPrecache() {
  return {
    name: 'inject-sw-precache',
    closeBundle() {
      const distDir = path.resolve('dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assetsDir = path.join(distDir, 'assets');
      const assetFiles = fs.existsSync(assetsDir)
        ? fs.readdirSync(assetsDir).map((f) => `/assets/${f}`)
        : [];

      const iconsDir = path.join(distDir, 'icons');
      const iconFiles = fs.existsSync(iconsDir)
        ? fs.readdirSync(iconsDir).map((f) => `/icons/${f}`)
        : [];

      const urls = ['/', '/index.html', '/manifest.webmanifest', ...iconFiles, ...assetFiles];
      const versionHash = crypto
        .createHash('sha256')
        .update(urls.join('|'))
        .digest('hex')
        .slice(0, 10);

      let sw = fs.readFileSync(swPath, 'utf8');
      sw = sw.replace('__CACHE_NAME__', `nitya-japa-${versionHash}`);
      sw = sw.replace('__PRECACHE_URLS__', JSON.stringify(urls, null, 2));
      fs.writeFileSync(swPath, sw, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), injectSwPrecache()],
  server: {
    port: 5173,
    host: 'localhost',
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
