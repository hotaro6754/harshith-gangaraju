// The portfolio as an MCP server: read-only, public, no sign-in, nothing stored.
// server.mjs mounts it at /mcp. Speaks the 2026-07-28 protocol and answers older clients too.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createMcpHandler, McpServer, ResourceTemplate } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import * as z from 'zod/v4';
import { catalog, contact, contactText, craftLabel, docs, entryText, profileText, search, SITE, tastes, tastesText, type Taste } from './catalog';
import { crafts, type Craft } from '../src/data/units';

const MAX_BODY = 64 * 1024;
const PER_MINUTE = 600; // per address; assistants call from shared servers, so this stays generous

const INSTRUCTIONS = `This is the portfolio of Harshith Gangaraju, product engineer and CTO of Qyverix, in Visakhapatnam, India.
Start with get_profile for who Harshith is, or search when the person describes a need. Open a work with fetch before describing it in detail, and use show_work when seeing it would help.
Say only what these tools return. If something is not here (prices, availability, client results, private systems), say so and point to get_contact. Do not invent numbers, clients or awards. Prices shown for BusinessOS, Cloud or Mail are what those products cost, never what Harshith charges. Link the portfolio page of any work you mention.`;

const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });
const fail = (t: string) => ({ ...text(t), isError: true });
const craftIds = crafts.map((c) => c.id) as [Craft, ...Craft[]];
const kinds = ['product', 'client', 'job', 'film', 'open-source', 'experiment'] as const;
const tasteIds = Object.keys(tastes) as [Taste, ...Taste[]];
const ids = () => catalog.map((e) => e.id).join(', ');

function build(root: string) {
  const s = new McpServer(
    { name: 'harshith-gangaraju', title: 'Harshith Gangaraju · Portfolio', version: '1.0.0', websiteUrl: SITE, icons: [{ src: `${SITE}/icon-192.png`, mimeType: 'image/png', sizes: ['192x192'] }] },
    { instructions: INSTRUCTIONS, maxToolInputElements: 50 },
  );

  s.registerTool('get_profile', {
    title: 'Who is Harshith?',
    description: 'Who Harshith Gangaraju is: role, studio, crafts, tools and films.',
    annotations: read,
  }, async () => text(profileText));

  s.registerTool('list_work', {
    title: 'List the work',
    description: 'Every product, client site, film and open-source project, one line each. Filter by craft or kind.',
    inputSchema: z.object({
      craft: z.enum(craftIds).optional().describe('Only work that needed this craft'),
      kind: z.enum(kinds).optional().describe('Only this kind of work'),
    }),
    annotations: read,
  }, async ({ craft, kind }) => {
    const hit = catalog.filter((e) => (!craft || e.crafts.includes(craft)) && (!kind || e.kind === kind));
    if (!hit.length) return text('No work matches both filters. Try one of them alone.');
    return text(hit.map((e) => `- ${e.id}: ${e.title}. ${e.line} [${[e.kind, e.role, e.when, ...e.crafts.map(craftLabel)].join('; ')}] ${e.page === SITE ? e.live : e.page}`).join('\n'));
  });

  s.registerTool('search', {
    title: 'Search the portfolio',
    description: 'Search all work, profile, tastes and contact details by keyword, for example "restaurant billing", "QR event entry" or "luxury showroom". Returns ids to pass to fetch.',
    inputSchema: z.object({ query: z.string().min(1).max(300).describe('A few keywords') }),
    outputSchema: z.object({ results: z.array(z.object({ id: z.string(), title: z.string(), url: z.string() })) }),
    annotations: read,
  }, async ({ query }) => {
    const out = { results: search(query).map(({ id, title, url }) => ({ id, title, url })) };
    return { ...text(JSON.stringify(out)), structuredContent: out };
  });

  s.registerTool('fetch', {
    title: 'Read one work in full',
    description: 'The full story of one item by id: brief, what Harshith did, why, process, numbers and credits. Ids come from search or list_work; "profile", "tastes" and "contact" work too.',
    inputSchema: z.object({ id: z.string().min(1).max(80) }),
    outputSchema: z.object({ id: z.string(), title: z.string(), text: z.string(), url: z.string() }),
    annotations: read,
  }, async ({ id }) => {
    const d = docs.find((x) => x.id === id.trim().toLowerCase());
    if (!d) return fail(`Nothing here has the id "${id}". Ids: ${docs.map((x) => x.id).join(', ')}`);
    const out = { id: d.id, title: d.title, text: d.text, url: d.url };
    return { ...text(JSON.stringify(out)), structuredContent: out };
  });

  s.registerTool('show_work', {
    title: 'Show a picture of the work',
    description: 'One real screen or film frame of a work, as an image. Most works have several; pass picture to see another one.',
    inputSchema: z.object({
      id: z.string().min(1).max(80).describe('Work id from search or list_work'),
      picture: z.number().int().min(1).max(20).optional().describe('Which picture, starting at 1'),
    }),
    annotations: read,
  }, async ({ id, picture = 1 }) => {
    const e = catalog.find((x) => x.id === id.trim().toLowerCase());
    if (!e) return fail(`No work has the id "${id}". Ids: ${ids()}`);
    if (!e.shots.length) return text(`${e.title} has no public pictures. ${e.page}`);
    const shot = e.shots[picture - 1];
    if (!shot) return fail(`${e.title} has ${e.shots.length} picture(s).`);
    const data = (await readFile(join(root, shot.file))).toString('base64');
    const others = e.shots.map((x, i) => (i === picture - 1 ? '' : `${i + 1}. ${x.caption}`)).filter(Boolean);
    return {
      content: [
        { type: 'image' as const, data, mimeType: 'image/webp' },
        { type: 'text' as const, text: `${e.title}: ${shot.caption}\n${SITE}${shot.file}\nPage: ${e.page}${others.length ? `\n\nMore pictures:\n${others.join('\n')}` : ''}` },
      ],
    };
  });

  s.registerTool('get_tastes', {
    title: 'What does Harshith love?',
    description: 'Music, films and shows, anime and manga, games, design principles, drawing and photography, from the Beyond section of the site.',
    inputSchema: z.object({ topic: z.enum(tasteIds).optional().describe('Leave out for everything') }),
    annotations: read,
  }, async ({ topic }) => text(topic ? tastes[topic] : tastesText));

  s.registerTool('get_contact', {
    title: 'Contact Harshith',
    description: 'Email, LinkedIn, GitHub and studio links, and what to put in a first email. This server cannot send messages.',
    annotations: read,
  }, async () => text(contactText));

  s.registerResource('profile', 'portfolio://profile', { title: 'Harshith Gangaraju', description: 'Role, crafts, tools and films', mimeType: 'text/markdown' },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text: profileText }] }));
  s.registerResource('work', new ResourceTemplate('portfolio://work/{id}', {
    list: async () => ({ resources: catalog.map((e) => ({ uri: `portfolio://work/${e.id}`, name: e.id, title: e.title, description: e.line, mimeType: 'text/markdown' })) }),
  }), { title: 'A work', description: 'The full story of one work', mimeType: 'text/markdown' }, async (uri, { id }) => {
    const e = catalog.find((x) => x.id === id);
    if (!e) throw new Error(`No work has the id "${id}"`);
    return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: entryText(e) }] };
  });

  s.registerPrompt('fit_check', {
    title: 'Is Harshith right for my project?',
    description: 'Compares your brief with the real work and says honestly what matches and what does not.',
    argsSchema: z.object({ brief: z.string().max(4000).describe('What you want built, for whom, and what is wrong today') }),
  }, ({ brief }) => ({ messages: [{ role: 'user' as const, content: { type: 'text' as const, text: `Here is my project:\n\n${brief}\n\nUse this portfolio to tell me whether Harshith Gangaraju is a good fit. Search for related work, read the two or three closest cases, and show me one picture. Then say plainly what matches, what the portfolio does not show, and what I should ask. Finish with a short email to ${contact.email} that I can send.` } }] }));
  s.registerPrompt('tour', {
    title: 'Give me the two-minute tour',
    description: 'A short guided walk through the three strongest works, with pictures.',
  }, () => ({ messages: [{ role: 'user' as const, content: { type: 'text' as const, text: 'Give me a two-minute tour of Harshith Gangaraju’s portfolio. Say who Harshith is in two sentences, then pick three works that differ from each other. For each one read the case, show one picture, and tell me the idea behind it in three sentences. End with the links.' } }] }));

  return s;
}

const HELP = `Harshith Gangaraju's portfolio, for AI assistants (MCP server).

Add this address to your assistant, then ask about the work:

  ${SITE}/mcp

Claude         Settings > Connectors > Add custom connector > paste the address
Claude Code    claude mcp add --transport http harshith ${SITE}/mcp
Other apps     choose "remote MCP server" or "Streamable HTTP"; no sign-in needed

Try: "Give me a tour of Harshith's work", "Has Harshith built anything for restaurants?"

The human version: ${SITE}
`;

const CORS = {
  // public facts, no sign-in and no cookies: any page may read them
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
};

export function createPortfolioMcp(root: string) {
  const onerror = (e: Error) => console.error('mcp:', e.message);
  const handler = createMcpHandler(() => build(root), { onerror, maxRequestBodySize: MAX_BODY, maxSubscriptions: 32 });
  const node = toNodeHandler(handler, { onerror, maxRequestBodySize: MAX_BODY });

  let hits = new Map<string, number>();
  setInterval(() => { hits = new Map(); }, 60_000).unref();
  // Caddy appends the address it saw, so only the last one can be trusted
  const caller = (req: IncomingMessage) => String(req.headers['x-forwarded-for'] ?? '').split(',').pop()!.trim() || req.socket.remoteAddress || '?';

  async function handle(req: IncomingMessage, res: ServerResponse) {
    for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Max-Age': '86400' }); return void res.end(); }
    // a person opening the address in a browser gets the instructions
    if ((req.method === 'GET' || req.method === 'HEAD') && !String(req.headers.accept ?? '').includes('text/event-stream')) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
      return void res.end(req.method === 'HEAD' ? undefined : HELP);
    }
    const who = caller(req);
    const n = (hits.get(who) ?? 0) + 1;
    hits.set(who, n);
    if (n > PER_MINUTE) {
      res.writeHead(429, { 'Content-Type': 'text/plain', 'Retry-After': '60' });
      return void res.end('Too many requests. Try again in a minute.');
    }
    await node(req as never, res as never);
  }
  return { handle, close: () => handler.close() };
}
