import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TMDB_BASE = 'https://api.themoviedb.org/3';
const SAFE_TMDB_PATH = /^\/[a-zA-Z0-9_/-]+$/;

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Stateless same-origin TMDB proxy: reads admin token strictly from request header (never stored on server)
  app.get('/api/tmdb/*', async (req, res) => {
    const token = (req.header('x-tmdb-token') || '').trim();
    if (!token) {
      res.status(400).json({ status_message: 'Missing x-tmdb-token header.' });
      return;
    }

    const rawSuffix = `/${String((req.params as Record<string, string>)[0] || '')}`;
    if (!SAFE_TMDB_PATH.test(rawSuffix) || rawSuffix.includes('..')) {
      res.status(400).json({ status_message: 'Invalid TMDB endpoint path.' });
      return;
    }

    try {
      const targetUrl = new URL(`${TMDB_BASE}${rawSuffix}`);
      for (const [key, value] of Object.entries(req.query)) {
        if (key === 'api_key') continue;
        if (typeof value === 'string') {
          targetUrl.searchParams.set(key, value);
        }
      }

      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token.includes('.')) {
        headers.Authorization = `Bearer ${token}`;
      } else {
        targetUrl.searchParams.set('api_key', token);
      }

      const upstream = await fetch(targetUrl.toString(), { headers });
      const retryAfter = upstream.headers.get('retry-after');
      if (retryAfter) {
        res.setHeader('Retry-After', retryAfter);
      }

      const text = await upstream.text();
      res.status(upstream.status).type('application/json').send(text);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream TMDB request failed.';
      res.status(502).json({ status_message: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reel server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
