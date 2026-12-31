import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const distDir = path.join(__dirname, 'dist');

const NO_CACHE = 'no-cache, no-store, must-revalidate';

app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', NO_CACHE);
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(distDir, 'sw.js'));
});

app.get('/.well-known/assetlinks.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(distDir, '.well-known', 'assetlinks.json'));
});

app.get('/download/nitya-japa-v1.5.0.apk', (_req, res) => {
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="nitya-japa-v1.5.0.apk"');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'downloads', 'nitya-japa-v1.5.0.apk'));
});

app.get('/download/nitya-japa-v1.2.0.apk', (_req, res) => {
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="nitya-japa-v1.2.0.apk"');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'downloads', 'nitya-japa-v1.2.0.apk'));
});

app.get('/download/nitya-japa-v1.0.0.apk', (_req, res) => {
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="nitya-japa-v1.0.0.apk"');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(distDir, 'downloads', 'nitya-japa-v1.0.0.apk'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'manifest.webmanifest'));
});

// Content-hashed Vite bundles can be cached aggressively
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '1y',
    immutable: true,
  })
);

// Serve remaining static files (icons, etc.) with short cache, never caching index.html
app.use(
  express.static(distDir, {
    index: false,
    maxAge: '1h',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', NO_CACHE);
        res.setHeader('Pragma', 'no-cache');
      }
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(404).end();
    return;
  }
  res.setHeader('Cache-Control', NO_CACHE);
  res.setHeader('Pragma', 'no-cache');
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Nitya Japa listening at http://localhost:${port}`);
});
