import type { IncomingMessage, ServerResponse } from 'node:http';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const SAFE_TMDB_PATH = /^\/[a-zA-Z0-9_/-]+$/;

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { status_message: 'Method not allowed.' });
    return;
  }

  const rawHeader = req.headers['x-tmdb-token'];
  const token = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '').trim();
  if (!token) {
    sendJson(res, 400, { status_message: 'Missing x-tmdb-token header.' });
    return;
  }

  const incomingUrl = new URL(req.url || '/', 'http://localhost');
  const rewrittenPathParts = incomingUrl.searchParams.getAll('__tmdb_path').filter(Boolean);
  const suffix =
    rewrittenPathParts.length > 0
      ? rewrittenPathParts.join('/')
      : incomingUrl.pathname.replace(/^\/api\/tmdb\/?/, '');

  const normalizedSuffix = `/${suffix.replace(/^\/+/, '')}`;
  if (!SAFE_TMDB_PATH.test(normalizedSuffix) || normalizedSuffix.includes('..')) {
    sendJson(res, 400, { status_message: 'Invalid TMDB endpoint path.' });
    return;
  }

  try {
    const targetUrl = new URL(`${TMDB_BASE}${normalizedSuffix}`);
    if (targetUrl.origin !== 'https://api.themoviedb.org' || !targetUrl.pathname.startsWith('/3/')) {
      sendJson(res, 400, { status_message: 'Invalid TMDB target URL.' });
      return;
    }

    for (const [key, value] of incomingUrl.searchParams.entries()) {
      if (key === 'api_key' || key === '__tmdb_path') continue;
      targetUrl.searchParams.set(key, value);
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
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream TMDB request failed.';
    sendJson(res, 502, { status_message: message });
  }
}
