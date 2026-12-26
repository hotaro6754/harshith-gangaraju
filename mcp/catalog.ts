// What the MCP server knows. Built from the same data files the pages are built from, so the two
// cannot drift apart. Only facts the site already publishes go in: draft case studies without a page,
// unconfirmed credits and the panel's address stay out.
import { qyverix, clients } from '../src/data/clients';
import { works, lab, films as reels, filmCredit } from '../src/data/works';
import { cases, type Block } from '../src/data/cases';
import { crafts, craftName, type Craft } from '../src/data/units';
import { music, films, shelf, games, design, tools, photos, sketches } from '../src/data/interests';

export const SITE = 'https://harshith.qyverix.in';
const abs = (p: string) => (p.startsWith('/') ? SITE + p : p);
const bullets = (items: string[]) => items.map((x) => `- ${x}`).join('\n');

export interface Shot { file: string; caption: string }
export interface Entry {
  id: string;
  title: string;
  kind: 'product' | 'client' | 'job' | 'film' | 'open-source' | 'experiment';
  line: string;
  role: string;
  when: string;
  crafts: Craft[];
  tags: string[];
  page: string; // where it lives on the portfolio
  live?: string; // the thing itself
  text: string; // the whole story, markdown
  shots: Shot[];
}

// a case block as plain markdown; blocks that are only pictures say nothing here
function blockText(b: Block): string {
  switch (b.t) {
    case 'story': return `## ${b.h}\n${b.body.join('\n\n')}`;
    case 'film': return `## Film: ${b.title}\n${abs(b.src)} (${b.duration}). ${filmCredit}`;
    case 'stats': return `## Numbers\n${bullets(b.items.map(([n, l]) => `${n} ${l}`))}${b.note ? `\n\nNote: ${b.note}` : ''}`;
    case 'versions': return `## ${b.h}\n${bullets(b.items.map((r) => r.join(' · ')))}`;
    case 'notes': return `## ${b.h}\n${bullets(b.items.map((n) => `${n.tc} ${n.note}. Fix: ${n.fix}`))}`;
    case 'rejected': return `## ${b.h}\n${bullets(b.items.map(([a, why]) => `${a}: ${why}`))}`;
    case 'flow': return `## ${b.h}\n${bullets(b.steps.map((s) => `${s.k}: ${s.d}`))}`;
    case 'claims': return `## ${b.h}\n${bullets(b.items.map(([a]) => a))}`;
    case 'credits': {
      const settled = b.items.filter(([, v]) => !/to confirm|pending/i.test(v));
      return settled.length ? `## Credits\n${bullets(settled.map(([k, v]) => `${k}: ${v}`))}` : '';
    }
    default: return '';
  }
}
const caseText = (slug: string) => (cases[slug] ?? []).map(blockText).filter(Boolean).join('\n\n');

const bySlug = new Map(works.map((w) => [w.slug, w]));
const slugOf = (href?: string) => (href?.startsWith('/work/') ? href.slice(6) : undefined);
const story = (o: { brief: string; did: string; why: string; note?: string; audit?: string }) =>
  [`Brief: ${o.brief}`, `What Harshith did: ${o.did}`, o.audit, `Why it works this way: ${o.why}`, o.note && `Note: ${o.note}`].filter(Boolean).join('\n\n');
const shotsOf = (s: { src: string; alt: string }[]): Shot[] => s.map((x) => ({ file: x.src, caption: x.alt }));

const products: Entry[] = qyverix.products.map((p) => {
  const slug = p.id === 'reels' ? 'qyverix' : slugOf(p.href);
  const w = slug ? bySlug.get(slug) : undefined;
  const extra = slug ? caseText(slug) : '';
  return {
    id: ({ site: 'qyverix-site', mail: 'qyverix-mail', reels: 'films' } as Record<string, string>)[p.id] ?? slug ?? p.id,
    title: p.name,
    kind: p.id === 'reels' ? 'film' : 'product',
    line: p.line,
    role: p.id === 'reels' ? 'Creative, art and motion direction' : 'CTO at Qyverix: design and build',
    when: qyverix.when,
    crafts: p.crafts,
    tags: [...(w?.disciplines ?? []), 'Qyverix', ...(p.id === 'mail' ? ['email', 'webmail'] : [])],
    page: slug ? `${SITE}/work/${slug}` : `${SITE}/work`,
    live: p.url,
    text: [story(p), extra].filter(Boolean).join('\n\n'),
    shots: p.film ? p.film.map((x) => ({ file: x.poster, caption: x.title })) : shotsOf(p.shots),
  };
});

const clientWork: Entry[] = clients.map((c) => {
  const slug = slugOf(c.href);
  const extra = slug ? caseText(slug) : '';
  return {
    id: slug ?? ({ osb: 'om-sri-balaji' } as Record<string, string>)[c.id] ?? c.id,
    title: c.name,
    kind: c.id === 'zodeck' ? 'job' : 'client',
    line: c.title,
    role: c.role,
    when: c.when,
    crafts: [c.craft, ...c.also],
    tags: slug ? (bySlug.get(slug)?.disciplines ?? []) : [],
    page: slug ? `${SITE}/work/${slug}` : `${SITE}/work`,
    live: c.url,
    text: [story(c), extra].filter(Boolean).join('\n\n'),
    shots: shotsOf(c.shots),
  };
});

// case pages that are neither a Qyverix product nor in the client list
const taken = new Set([...products, ...clientWork].map((e) => e.page));
const rest: Entry[] = works.filter((w) => !taken.has(`${SITE}/work/${w.slug}`)).map((w) => ({
  id: w.slug,
  title: w.title,
  kind: w.status === 'open' ? 'open-source' : 'client',
  line: w.kicker,
  role: w.role,
  when: w.year,
  crafts: [],
  tags: w.disciplines,
  page: `${SITE}/work/${w.slug}`,
  live: w.url ?? w.repo,
  text: [w.argument, caseText(w.slug)].filter(Boolean).join('\n\n'),
  shots: [{ file: w.cover, caption: w.coverAlt }],
}));

const known = new Set(clientWork.map((e) => e.title));
const experiments: Entry[] = lab.filter((l) => !known.has(l.title)).map((l) => ({
  id: l.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  title: l.title,
  kind: l.label === 'GitHub' ? 'open-source' : 'experiment',
  line: l.line,
  role: l.role,
  when: '2026',
  crafts: [],
  tags: l.tags,
  page: SITE,
  live: abs(l.href),
  text: l.line,
  shots: [],
}));

export const catalog: Entry[] = [...clientWork, ...products, ...rest, ...experiments];

export const profile = {
  name: 'Harshith Gangaraju',
  headline: 'Product Engineer. Creative Thinker. Systems Builder.',
  role: `CTO at Qyverix (${qyverix.when})`,
  location: 'Visakhapatnam, India',
  about: `Takes products apart and builds them better: product engineering, interfaces and the systems underneath. ${qyverix.intro}`,
  also: clients.filter((c) => c.id === 'zodeck').map((c) => `${c.role} at ${c.name} (${c.when})`),
  crafts: crafts.map((c) => `${c.name}: ${c.line}`),
  tools: tools.map((t) => `${t.group}: ${t.items.join(', ')}`),
  films: reels.map((r) => `${r.title}, ${r.kicker} (${r.duration}, ${r.spec}): ${abs(r.src)}`),
  filmCredit,
  website: SITE,
};

export const contact = {
  email: 'cto@qyverix.in',
  linkedin: 'https://www.linkedin.com/in/harshith-gangaraju-09a69638b/',
  github: 'https://github.com/hotaro6754',
  studio: 'https://qyverix.in',
};

const list = (g: 'fav' | 'kid') => games.filter((x) => x.group === g).map((x) => x.name).join(', ');
export const tastes = {
  music: music.moods.map((m) => `${m.name} (${m.note}): ${m.artists.join(', ')}`).join('\n'),
  films: [
    `Shows: ${films.shows.map((s) => s.title).join(', ')}`,
    `Films: ${[...films.tickets, films.crime].map((t) => `${t.title}${t.note ? ` (“${t.note}”)` : ''}`).join(', ')}`,
    `What ties them together: ${films.threads.map((t) => t.name).join(', ')}`,
  ].join('\n'),
  anime: `Anime: ${shelf.anime.join(', ')}\nManga: ${shelf.manga.join(', ')}`,
  games: `Favourites: ${list('fav')}\nGrew up on: ${list('kid')}`,
  design: [
    ...design.words.map((w) => `${w.name}: ${w.line}`),
    `Learns from: ${design.refs.map((r) => `${r.name} (${r.note})`).join(', ')}`,
  ].join('\n'),
  making: `Drawing in blue ballpoint, no pencil, no undo: ${sketches.map((s) => s.alt.toLowerCase()).join('; ')}.\nPhotography: ${photos.map((p) => p.alt.toLowerCase()).join('; ')}.`,
};
export type Taste = keyof typeof tastes;

export const craftLabel = (c: Craft) => craftName[c];

export function entryText(e: Entry): string {
  return [
    `# ${e.title}`,
    `“${e.line}”`,
    bullets([
      `Role: ${e.role}`,
      `When: ${e.when}`,
      ...(e.crafts.length ? [`Crafts: ${e.crafts.map(craftLabel).join(', ')}`] : []),
      ...(e.tags.length ? [`Tags: ${e.tags.join(', ')}`] : []),
      `On the portfolio: ${e.page}`,
      ...(e.live ? [`${e.kind === 'open-source' ? 'Source' : 'Live'}: ${e.live}`] : []),
    ]),
    e.text,
    e.shots.length ? `## Pictures (show_work)\n${e.shots.map((s, i) => `${i + 1}. ${s.caption}`).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
}

export const profileText = [
  `# ${profile.name}`, profile.headline,
  bullets([`Role: ${profile.role}`, ...profile.also.map((a) => `Also: ${a}`), `Based in: ${profile.location}`, `Website: ${profile.website}`]),
  profile.about,
  `## Crafts\n${bullets(profile.crafts)}`, `## Tools\n${bullets(profile.tools)}`,
  `## Films\n${bullets(profile.films)}\n\n${profile.filmCredit}`,
].join('\n\n');
export const tastesText = `# What Harshith loves\n\n${Object.entries(tastes).map(([k, v]) => `## ${k}\n${v}`).join('\n\n')}`;
export const contactText = `# Contact Harshith\n\n${bullets([`Email: ${contact.email}`, `LinkedIn: ${contact.linkedin}`, `GitHub: ${contact.github}`, `Studio: ${contact.studio}`])}\n\nA first email that says what the product is, who uses it, what is wrong today and when it is needed gets the most useful answer.`;

export interface Doc { id: string; title: string; text: string; url: string }
// works first: when a search ties, the work wins over the profile
export const docs: Doc[] = [
  ...catalog.map((e) => ({ id: e.id, title: e.title, text: entryText(e), url: e.page })),
  { id: 'profile', title: profile.name, text: profileText, url: SITE },
  { id: 'tastes', title: 'What Harshith loves', text: tastesText, url: `${SITE}/#beyond` },
  { id: 'contact', title: 'Contact Harshith', text: contactText, url: `${SITE}/#contact` },
];

const STOP = new Set('a an and are as at be by did do does for from has have he her him his how i in is it me my of on or she that the their them they this to was what when where which who with work works worked project projects built build harshith gangaraju'.split(' '));
const words = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
const index = docs.map((d) => ({ d, title: words(d.title), lead: words(d.text.slice(0, 700)), body: words(d.text) }));
// "restaurants" should find "restaurant": two words match when one starts the other and they differ by a short ending
const near = (a: string, b: string) => (Math.min(a.length, b.length) >= 4 && Math.abs(a.length - b.length) <= 3 && (a.startsWith(b) || b.startsWith(a)));
const found = (list: string[], w: string) => (list.includes(w) ? 1 : list.some((x) => near(x, w)) ? 0.7 : 0);

export function search(query: string, limit = 6): Doc[] {
  const q = [...new Set(words(query))].filter((w) => !STOP.has(w));
  if (!q.length) return [];
  return index
    .map(({ d, title, lead, body }) => {
      let score = 0; let hit = 0;
      for (const w of q) {
        const s = Math.max(6 * found(title, w), 3 * found(lead, w), found(body, w));
        if (s) hit += 1;
        score += s;
      }
      return { d, score: score * (hit / q.length) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .filter((r, _, all) => r.score * 3 >= all[0].score) // drop the long tail of near misses
    .slice(0, limit)
    .map((r) => r.d);
}
