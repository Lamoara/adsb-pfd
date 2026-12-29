// Static files plus a small proxy to adsb.lol, which sends no CORS headers.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = process.env.PORT ?? 8080;
const ROOT = import.meta.dirname;
const AREA = '40.47/-3.56/50'; // Madrid-Barajas, 50 NM
const CACHE_MS = 5000; // several open tabs still make one request upstream
const KEY = process.env.ADSB_API_KEY; // optional, raises the 500 requests/day limit

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};
const PUBLIC = /^\/(index\.html|style\.css|src\/[\w-]+\.js|recordings\/[\w-]+\.json)$/;

let cache = { until: 0, body: null };

async function aircraft() {
  if (Date.now() < cache.until) return cache.body;

  const entry = { until: Date.now() + CACHE_MS };
  entry.body = fetch(`https://api.adsb.lol/v2/point/${AREA}`, {
    headers: KEY ? { 'x-api-key': KEY } : {},
    signal: AbortSignal.timeout(5000),
  }).then((r) => {
    if (r.status === 429) {
      // Over the limit: leave adsb.lol alone for as long as it asks
      const wait = Number(r.headers.get('retry-after')) || 60;
      entry.until = Date.now() + wait * 1000;
      throw new Error('adsb.lol request limit reached');
    }
    if (!r.ok) throw new Error(`adsb.lol answered ${r.status}`);
    return r.text();
  });
  cache = entry;
  return entry.body;
}

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const send = (status, type, body) => response.writeHead(status, { 'content-type': type }).end(body);
  try {
    if (path === '/api/health') return send(200, TYPES['.json'], '{"ok":true}');
    if (path === '/api/aircraft') return send(200, TYPES['.json'], await aircraft());
    const file = path === '/' ? '/index.html' : path;
    if (!PUBLIC.test(file)) return send(404, 'text/plain', 'Not found');
    return send(200, TYPES[extname(file)], await readFile(join(ROOT, normalize(file))));
  } catch (error) {
    const missing = error.code === 'ENOENT';
    return send(missing ? 404 : 502, 'text/plain', missing ? 'Not found' : error.message);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
