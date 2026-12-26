// npm run test:mcp  (needs a build). Starts server.mjs and talks to /mcp the way an assistant does.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const PORT = 3900 + Math.floor(Math.random() * 90);
const base = `http://127.0.0.1:${PORT}`;
let child;
let seq = 0;

const post = (body, headers = {}) => fetch(`${base}/mcp`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
async function rpc(method, params = {}) {
  const r = await post({ jsonrpc: '2.0', id: ++seq, method, params });
  const t = await r.text();
  const json = t.startsWith('{') ? t : t.split('\n').find((l) => l.startsWith('data: {'))?.slice(6);
  return JSON.parse(json);
}
const call = async (name, args = {}) => (await rpc('tools/call', { name, arguments: args })).result;

before(async () => {
  child = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i += 1) {
    try { if ((await fetch(`${base}/health`)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
});
after(() => child.kill());

test('handshake names the server and tells the assistant how to use it', async () => {
  const { result } = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  assert.equal(result.serverInfo.name, 'harshith-gangaraju');
  assert.match(result.instructions, /Do not invent/);
});

test('every tool is listed, described and read-only', async () => {
  const { tools } = (await rpc('tools/list')).result;
  assert.deepEqual(tools.map((t) => t.name).sort(), ['fetch', 'get_contact', 'get_profile', 'get_tastes', 'list_work', 'search', 'show_work']);
  for (const t of tools) { assert.ok(t.description.length > 20); assert.equal(t.annotations.readOnlyHint, true); }
});

test('search finds the work a person would mean', async () => {
  const first = async (query) => (await call('search', { query })).structuredContent.results[0]?.id;
  assert.equal(await first('restaurant billing'), 'businessos');
  assert.equal(await first('restaurants'), 'businessos');
  assert.equal(await first('QR event entry scanner'), 'avirbhav');
  assert.equal(await first('salon'), 'toniandguy');
  assert.equal(await first('hosting rollback'), 'cloud');
  assert.equal(await first('healthcare claims'), 'rcmexcel');
  assert.equal(await first('luxury showroom tiles'), 'living-lines');
  assert.equal(await first('email'), 'qyverix-mail');
  assert.equal(await first('zzzz qqqq'), undefined);
});

test('every work can be read, every picture exists, and nothing private leaks', async () => {
  const listed = (await call('list_work')).content[0].text.split('\n').map((l) => /^- ([a-z0-9-]+):/.exec(l)[1]);
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(listed.length >= 19);
  let all = '';
  for (const id of [...listed, 'profile', 'tastes', 'contact']) {
    const r = await call('fetch', { id });
    assert.ok(!r.isError, id);
    all += r.content[0].text;
  }
  for (const m of all.matchAll(/https:\/\/harshith\.qyverix\.in(\/[^\s)"\\]*)/g)) {
    const path = m[1].split('#')[0].replace(/[.,]$/, '');
    if (path !== '/') assert.ok(existsSync(`dist${path}`), `dead link: ${path}`);
  }
  assert.doesNotMatch(all, /panel\.qyverix\.in|to confirm|pending licence|ISRO|undefined|\[object/i);
  assert.deepEqual([...new Set(all.match(/[\w.+-]+@[\w-]+\.[\w.]+\w/g))], ['cto@qyverix.in']);
  for (const id of listed) {
    const count = Number(/(\d+)\. [^\n]*$/.exec(JSON.parse((await call('fetch', { id })).content[0].text).text.split('## Pictures (show_work)\n')[1] ?? '')?.[1] ?? 0);
    for (let picture = 1; picture <= count; picture += 1) {
      const [img] = (await call('show_work', { id, picture })).content;
      assert.equal(img.type, 'image');
      assert.equal(Buffer.from(img.data, 'base64').subarray(8, 12).toString(), 'WEBP');
    }
  }
});

test('bad input gets an answer, not a crash', async () => {
  assert.equal((await call('fetch', { id: '../../package.json' })).isError, true);
  assert.equal((await call('show_work', { id: 'cloud', picture: 19 })).isError, true);
  assert.equal((await call('show_work', { id: 'cloud', picture: 999 })).isError, true);
  assert.equal((await call('search', { query: 'x'.repeat(301) })).isError, true);
  assert.equal((await post('{not json')).status, 400);
  assert.equal((await post('x'.repeat(70_000))).status, 413);
  assert.ok((await fetch(`${base}/health`)).ok);
});

test('a browser gets instructions, other pages work, and other POSTs are still refused', async () => {
  const page = await fetch(`${base}/mcp`, { headers: { Accept: 'text/html' } });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Add custom connector/);
  assert.equal((await fetch(`${base}/mcp`, { method: 'OPTIONS' })).status, 204);
  assert.equal((await fetch(`${base}/`, { method: 'POST' })).status, 405);
  assert.match(await (await fetch(`${base}/`)).text(), /Harshith/);
  assert.equal((await fetch(`${base}/dist-mcp/mcp.mjs`)).status, 404);
});

test('one address cannot flood it', async () => {
  const h = { 'X-Forwarded-For': '1.1.1.1, 203.0.113.9' };
  const codes = [];
  for (let i = 0; i < 605; i += 1) { const r = await post({ jsonrpc: '2.0', method: 'notifications/initialized' }, h); await r.arrayBuffer(); codes.push(r.status); }
  assert.ok(codes.slice(0, 600).every((c) => c === 202));
  assert.equal(codes.at(-1), 429);
  assert.equal((await rpc('tools/list')).error, undefined);
});
