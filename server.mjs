// Production server for the static Earth-6754 build. No dependencies.
// - serves dist/ on 0.0.0.0:$PORT (default 3000, the stack port)
// - builds dist/ first if it is missing, so `npm start` alone is enough
// - /mcp is the portfolio for AI assistants (built from mcp/ into dist-mcp/); the site runs without it
// - everything else is GET/HEAD only: bot probes (fake Next.js server actions, wp-login, .env) get a quiet 405/404
// - /health answers 200 for container health checks
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve('dist');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const MCP = resolve('dist-mcp/mcp.mjs');

if (!existsSync(join(ROOT, 'index.html')) || !existsSync(MCP)) {
  console.log('build missing: building…');
  const r = spawnSync('npm', ['run', existsSync(join(ROOT, 'index.html')) ? 'build:mcp' : 'build'], { stdio: 'inherit', shell: true });
  if (r.status !== 0 && !existsSync(join(ROOT, 'index.html'))) process.exit(r.status ?? 1);
}

// the site must stay up even if the MCP bundle is missing or broken
let mcp = null;
try { mcp = (await import(pathToFileURL(MCP).href)).createPortfolioMcp(ROOT); } catch (e) { console.error('mcp: not available:', e.message); }

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.webmanifest': 'application/manifest+json',
};
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
};

// map a URL path to a file inside dist/, never outside it
function resolveFile(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  const safe = normalize(p).replace(/^(\.\.[/\\])+/, '');
  const base = join(ROOT, safe);
  if (!base.startsWith(ROOT)) return null;
  for (const cand of [base, join(base, 'index.html'), `${base}.html`]) {
    try { if (statSync(cand).isFile()) return cand; } catch {}
  }
  return null;
}

function send(req, res, file, status = 200) {
  const st = statSync(file);
  const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
  const hashed = file.includes(`${join(ROOT, '_astro')}`);
  const headers = {
    ...SECURITY,
    'Content-Type': type,
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : type.startsWith('text/html') ? 'public, max-age=0, must-revalidate' : 'public, max-age=86400',
    'Accept-Ranges': 'bytes',
    'Last-Modified': st.mtime.toUTCString(),
  };
  // byte ranges, so films can seek
  const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if (range && status === 200) {
    let start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : st.size - 1;
    if (!range[1]) end = st.size - 1;
    if (start >= st.size || start < 0 || end >= st.size || start > end) {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${st.size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(status, { ...headers, 'Content-Length': st.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (mcp && (url.pathname === '/mcp' || url.pathname === '/mcp/')) {
    return mcp.handle(req, res).catch((e) => {
      console.error('mcp:', e.message);
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end();
    });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain', ...SECURITY });
    return res.end('Method not allowed');
  }
  const file = resolveFile(url.pathname);
  if (file) return send(req, res, file);
  const notFound = join(ROOT, '404.html');
  if (existsSync(notFound)) return send(req, res, notFound, 404);
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
});

server.listen(PORT, HOST, () => console.log(`Earth-6754 listening on http://${HOST}:${PORT}`));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)));
