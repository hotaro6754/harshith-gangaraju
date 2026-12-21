// Selected work. Every fact traces to a live URL, a repository, or Harshith's own account
// (2026-12-20). Images are real captures of the live, signed-out pages unless the caption says otherwise.
export type Status = 'live' | 'open' | 'built' | 'film';

export interface Work {
  slug: string;
  n: string; // unit number
  title: string;
  kicker: string; // the product's own line
  argument: string; // the creative argument, one sentence
  role: string;
  disciplines: string[];
  year: string;
  status: Status;
  statusLabel: string;
  url?: string;
  repo?: string;
  cover: string; // 16:10 capture
  coverAlt: string;
  tone: string; // accent behind the capture
  detail?: string; // a second capture
  phone?: string; // mobile capture for the phone mockup
  featured?: boolean;
}

export const works: Work[] = [
  {
    slug: 'panel',
    n: 'W01',
    title: 'Qyverix Panel',
    kicker: 'Every site, every disk, one room.',
    argument: 'A control panel should tell you what needs you, not show you everything it can measure.',
    role: 'Re-audit and full product redesign',
    disciplines: ['Product design', 'Interface', 'Systems'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live · operators only',
    url: 'https://panel.qyverix.in',
    cover: '/work/live/panel.webp',
    coverAlt: 'Qyverix Panel dashboard: “9 sites answering. Four things need you.” beside a processor gauge',
    tone: '#ff5b1f',
    featured: true,
  },
  {
    slug: 'cloud',
    phone: '/work/phone/cloud.webp',
    n: 'W02',
    title: 'Qyverix Cloud',
    kicker: 'Ship in minutes. Undo in seconds.',
    argument: 'Hosting is sold on rollback, so the whole product is built around putting the last build back.',
    role: 'Re-audit and full product redesign',
    disciplines: ['Product design', 'Interface', 'Motion'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live',
    url: 'https://cloud.qyverix.in',
    cover: '/work/live/cloud.webp',
    coverAlt: 'Qyverix Cloud homepage: “Ship in minutes. Undo in 06 seconds.” beside a stack of kept builds',
    tone: '#ff5b1f',
    featured: true,
  },
  {
    slug: 'businessos',
    phone: '/work/phone/os.webp',
    n: 'W03',
    title: 'BusinessOS',
    kicker: 'Run the day, not the paperwork.',
    argument: 'Each business already has a system on paper; the software should replace that exact bill book, KOT pad or register.',
    role: 'Re-audit, product feel and launch film',
    disciplines: ['Product design', 'Interface', 'Film'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live · ₹499/month',
    url: 'https://os.qyverix.in',
    cover: '/work/live/os.webp',
    coverAlt: 'BusinessOS homepage: “Run the day, not the paperwork.” above paper bill books for shops, restaurants, pharmacies and clinics',
    tone: '#e9431f',
    featured: true,
  },
  {
    slug: 'toniandguy',
    phone: '/work/phone/toni.webp',
    n: 'W04',
    title: 'TONI&GUY Vizianagaram',
    kicker: 'The art of your next identity.',
    argument: 'A salon franchise site written as a fashion issue, where the brand is the protagonist and the local salon is the address.',
    role: 'Concept, art direction, design and build',
    disciplines: ['Art direction', 'Editorial', 'Creative development'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live',
    url: 'https://toniandguyvzm.com',
    cover: '/work/live/toni.webp',
    coverAlt: 'TONI&GUY Essensuals Vizianagaram homepage: the Trixie Cut campaign, “The art of your next identity.”',
    tone: '#1f4a37',
    featured: true,
  },
  {
    slug: 'rcmexcel',
    n: 'W05',
    title: 'RCMExcel',
    kicker: 'Learner to leader.',
    argument: 'Revenue-cycle work is invisible, so the film follows one claim through ten stages and the platform teaches each one.',
    role: 'E-learning platform and launch film',
    disciplines: ['Full-stack', 'Film direction', 'Product'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live',
    url: 'https://rcmexcel.com',
    cover: '/work/live/rcm.webp',
    coverAlt: 'RCMExcel homepage: an isometric revenue-cycle office, stage 05 of 10, Coding',
    tone: '#1fae8c',
    featured: true,
  },
  {
    slug: 'the-company',
    n: 'W06',
    title: 'The Company',
    kicker: 'Explain once.',
    argument: 'AI agents need an organisation, not a longer prompt: charters, a memory of your verdicts, and a cost for being confidently wrong.',
    role: 'Author: engine, office and economy',
    disciplines: ['AI systems', 'Agents', 'Open source'],
    year: '2026',
    status: 'open',
    statusLabel: 'Open source',
    repo: 'https://github.com/hotaro6754/the-company',
    cover: '/work/live/company.webp',
    coverAlt: 'The Company: a pixel office where each Claude Code specialist has a desk',
    tone: '#6b5cff',
    featured: true,
  },
  {
    slug: 'living-lines',
    phone: '/work/phone/living.webp',
    n: 'W07',
    title: 'Living Lines',
    kicker: 'Surfaces that redefine spatial flow.',
    argument: 'A luxury showroom should feel like one: dark, quiet, and lit by a single warm accent.',
    role: 'UI/UX re-audit and web presentation',
    disciplines: ['Art direction', 'UX', 'Web'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live',
    url: 'https://livinglines.in',
    cover: '/work/live/living.webp',
    coverAlt: 'Living Lines homepage, a dark showroom with warm light',
    tone: '#f08a24',
  },
  {
    slug: 'bandhan-ceramics',
    n: 'W08',
    title: 'Bandhan Ceramics',
    kicker: 'International quality. Indian price.',
    argument: 'Two lines and one warm red do the selling; the product stays in the room.',
    role: 'UI/UX re-audit and web presentation',
    disciplines: ['Art direction', 'Brand voice', 'Web'],
    year: '2026',
    status: 'live',
    statusLabel: 'Live',
    url: 'https://bandhanceramic.com',
    cover: '/work/live/bandhan.webp',
    coverAlt: 'Bandhan Ceramics trade page: “Curated for architects.”',
    tone: '#e5202e',
  },
  {
    slug: 'qyverix',
    n: 'W09',
    title: 'Qyverix showcase reel',
    kicker: 'One studio, one trace.',
    argument: 'Many products, one studio: a single gold trace runs through every real product screen.',
    role: 'Creative, art and motion direction',
    disciplines: ['Film', 'Motion', 'Brand'],
    year: '2026',
    status: 'film',
    statusLabel: 'Film · 71.7 s',
    url: 'https://qyverix.in',
    cover: '/work/film/qyx/v7-24.webp',
    coverAlt: 'Frame from the Qyverix brand film',
    tone: '#e6a93a',
  },
];

export interface LabItem { title: string; line: string; role: string; tags: string[]; href: string; label: string }
export const lab: LabItem[] = [
  { title: 'ZeroSlop', line: 'Quality gates you clone into your IDE, so an AI stops calling unwired work done.', role: 'Author', tags: ['AI', 'Method'], href: 'https://github.com/hotaro6754/ZeroSlop', label: 'GitHub' },
  { title: 'IdeaSpace', line: 'Campus ideas find builders: health scores, demand-driven workshops, a verified proof wall.', role: 'Product & full-stack', tags: ['Next.js', 'Prisma'], href: 'https://ideaspace-zeta.vercel.app/', label: 'Live' },
  { title: 'CyberOS', line: 'Links, email, SMS and QR codes correlated into one explainable fraud case.', role: 'Hackathon build', tags: ['FastAPI', 'Zeek', 'XGBoost'], href: 'https://github.com/hotaro6754/CYBER-OS', label: 'GitHub' },
  { title: 'MaskGuard', line: 'Finds sensitive columns and rewrites every query so each role sees only what it may.', role: 'Author', tags: ['Python', 'LightGBM', 'SQL'], href: 'https://github.com/hotaro6754/mask', label: 'GitHub' },
  { title: 'PS26145 NDR', line: 'SIH 2026: Zeek traffic through Redpanda into detection, fused into security cases.', role: 'Team build', tags: ['Zeek', 'Redpanda', 'Next.js'], href: 'https://github.com/hotaro6754/PRSNL', label: 'GitHub' },
  { title: 'Avirbhav 2K26', line: 'Registration and QR gate for a whole department: OTP sign-in, one pass per roll number, a volunteer scanner.', role: 'Design & engineering', tags: ['PHP', 'QR'], href: '/work/avirbhav', label: 'Case' },
  { title: 'Hotplate', line: 'A fictional smash-burger counter run like a print shop: “every burger is a print run of one.”', role: 'Art direction & build', tags: ['Next.js', 'GSAP'], href: 'https://hotplate-nu.vercel.app', label: 'Live' },
];

export const films = [
  { id: 'qyx', title: 'Qyverix', kicker: 'One studio, one trace', src: '/films/qyverix.mp4', poster: '/work/film/qyx/poster.webp', duration: '71.7 s', spec: '1080p · 60 fps' },
  { id: 'bos', title: 'BusinessOS', kicker: 'Launch film', src: '/films/businessos.mp4', poster: '/work/film/bos/poster.webp', duration: '45 s', spec: '4K' },
  { id: 'rcm', title: 'RCMExcel', kicker: 'Learner to leader', src: '/films/rcmexcel.mp4', poster: '/work/film/rcm/poster.webp', duration: '57.5 s', spec: '1080p · 30 fps' },
];

export const filmCredit = 'Creative, art and motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP).';
