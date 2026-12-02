import type { APIRoute } from 'astro';
import { projects } from '../data/projects';

// Static sitemap: every route this universe publishes.
export const GET: APIRoute = ({ site }) => {
  const base = (site?.href ?? 'https://harshith.qyverix.in/').replace(/\/$/, '');
  const paths = ['/', '/work', ...projects.map((p) => `/work/${p.slug}`), '/about', '/experiments', '/contact'];
  const today = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${base}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod><priority>${p === '/' ? '1.0' : p.startsWith('/work/') ? '0.8' : '0.6'}</priority></url>`).join('\n')}
</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
