import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { features, query } from './providers.js';
import { search, rows } from './places.js';

const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.wasm': 'application/wasm',
  '.gif': 'image/gif',
  '.txt': 'text/plain',
  '.md': 'text/plain',
};
const ttl = { flights: 30000, weather: 600000, traffic: 120000, news: 1800000 };
export function createDemo(env = process.env, request = fetch) {
  const allowed = features(env);
  const origins = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const cache = new Map();
  // Bound uncached upstream calls across the instance, including concurrent users.
  const quotas = new Map();
  function budget(id) {
    const now = Date.now();
    let meter = quotas.get(id);
    if (!meter || now >= meter.until) {
      meter = { until: now + 60000, left: id === 'news' ? 5 : 30 };
      quotas.set(id, meter);
    }
    return --meter.left >= 0;
  }
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const json = (status, data = {}) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify(data));
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(405);
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://localhost');
      if (pathname.startsWith('/api/')) {
        const origin = req.headers.origin;
        if (origin && origins.includes(origin)) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Vary', 'Origin');
        } else if (
          origin &&
          ![
            'https://' + req.headers.host,
            'http://' + req.headers.host,
          ].includes(origin)
        )
          return json(403);
        const id = pathname.slice(5);
        if (id === 'features') return json(200, allowed);
        if (id === 'cities')
          return json(200, search((searchParams.get('q') || '').slice(0, 70)));
        if (!Object.hasOwn(allowed, id) || !allowed[id]) return json(404);
        const raw = searchParams.get('city');
        if (!raw || !/^(0|[1-9]\d{0,5})$/.test(raw) || !rows[raw])
          return json(400);
        const key = id + ':' + raw;
        let entry = cache.get(key);
        if (!entry || entry.until <= Date.now()) {
          if (!budget(id)) return json(429);
          if (cache.size >= 300) cache.delete(cache.keys().next().value);
          entry = {
            until: Date.now() + ttl[id],
            data: query(id, raw, env, request),
          };
          cache.set(key, entry);
        }
        try {
          return json(200, await entry.data);
        } catch {
          cache.delete(key);
          return json(502);
        }
      }
      const file = pathname === '/' ? '/index.html' : pathname;
      if (!/^\/[\w./-]+$/.test(file) || file.includes('/.')) return json(404);
      const bytes = await readFile(resolve('dist', '.' + file));
      res.writeHead(200, {
        'Content-Type': mime[extname(file)] || 'application/octet-stream',
        'Cache-Control': file.startsWith('/cesium/')
          ? 'public,max-age=86400'
          : 'no-cache',
      });
      res.end(bytes);
    } catch {
      json(404);
    }
  });
}
if (import.meta.main) {
  const port = Number(process.env.PORT || 4180);
  createDemo().listen(
    port,
    process.env.RENDER ? '0.0.0.0' : '127.0.0.1',
    () => {
      console.log('Avix Demo http://localhost:' + port, features(process.env));
    },
  );
}
