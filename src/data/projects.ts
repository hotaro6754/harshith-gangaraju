// Every project fact traces to repository files or the owner's own account (marked `ownerAccount`).
export type Dimension = 'D-01 INK' | 'D-02 SIGNAL' | 'D-03 SKETCH' | 'D-04 PRINT';

export interface Project {
  slug: string;
  issue: string;
  title: string;
  kicker: string;
  dimension: Dimension;
  categories: string[];
  color: string; // issue spot colour
  cover: string; // real project image
  coverArt: string; // comic plate behind it
  year: string;
  role: string;
  logline: string;
  film?: { src: string; poster: string; duration: string; spec: string };
  stack?: string[];
  href?: string; // external source, shown on the back cover
}

export const filmCredit = 'Creative, art & motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP)';

export const projects: Project[] = [
  {
    slug: 'rcmexcel',
    issue: '001',
    title: 'RCMExcel',
    kicker: 'Learner to Leader',
    dimension: 'D-01 INK',
    categories: ['Motion / Film', 'Art Direction', 'Web Experiences'],
    color: '#1fae8c',
    cover: '/work/film/rcm/shot-02.webp',
    coverArt: '',
    year: '2026',
    role: 'Creative, art & motion direction · platform engineering',
    logline: 'A launch film that follows one claim through the ten stages of healthcare revenue-cycle work, and the learning platform it introduces.',
    stack: ['HyperFrames', 'GSAP', 'Next.js', 'Storyboards', 'Cue sheets'],
    film: { src: '/films/rcmexcel.mp4', poster: '/work/film/rcm/poster.webp', duration: '57.5 s', spec: '1920×1080 · 30 fps' },
  },
  {
    slug: 'qyverix',
    issue: '002',
    title: 'Qyverix',
    kicker: 'One studio, one trace',
    dimension: 'D-01 INK',
    categories: ['Motion / Film', 'Digital Products', 'Visual Design'],
    color: '#e6a93a',
    cover: '/work/film/qyx/v7-24.webp',
    coverArt: '',
    year: '2026',
    role: 'Brand film direction · ecosystem redesign (owner’s account)',
    logline: 'A studio brand film cut seven times in one evening, plus the products it shows: BusinessOS, Webmail, Cloud and the private operations platform.',
    stack: ['HyperFrames', 'GSAP', 'NestJS', 'Prisma', 'Brand system'],
    film: { src: '/films/qyverix.mp4', poster: '/work/film/qyx/poster.webp', duration: '71.7 s', spec: '1920×1080 · 60 fps' },
  },
  {
    slug: 'avirbhav',
    issue: '003',
    title: 'Avirbhav 2K26',
    kicker: 'An event, engineered',
    dimension: 'D-02 SIGNAL',
    categories: ['Digital Products', 'Creative Development'],
    color: '#1f4fff',
    cover: '/work/avirbhav/dancer-hero.webp',
    coverArt: '/work/avirbhav/stage-red-1100.webp',
    year: '2026',
    role: 'Design, architecture & engineering',
    logline: 'Registration and QR validation for the CS department: Gmail OTP sign-in, roll-number parsing, a unique registration lock, server-made QR passes and a volunteer scanner.',
    stack: ['PHP', 'Gmail OTP', 'Server-made QR', 'Volunteer scanner'],
  },
  {
    slug: 'living-lines',
    issue: '004',
    title: 'Living Lines',
    kicker: 'Surfaces that redefine spatial flow',
    dimension: 'D-04 PRINT',
    categories: ['Art Direction', 'Web Experiences'],
    color: '#f08a24',
    cover: '/work/visual/living_0.webp',
    coverArt: '',
    year: '2026',
    role: 'Design vision & visual direction',
    logline: 'A luxury surfaces and bathware showroom from Visakhapatnam, art-directed as a dark, quiet showroom with one warm accent.',
    stack: ['Art direction', 'Showroom web', 'One warm accent'],
  },
  {
    slug: 'bandhan-ceramics',
    issue: '005',
    title: 'Bandhan Ceramics',
    kicker: 'International quality. Indian price.',
    dimension: 'D-04 PRINT',
    categories: ['Art Direction', 'Visual Design'],
    color: '#e5202e',
    cover: '/work/visual/bandhan_0.webp',
    coverArt: '',
    year: '2026',
    role: 'Design vision',
    logline: 'A ceramics and sanitaryware brand told in two lines and one warm red; the product stays in the room.',
    stack: ['Brand voice', 'Art direction', 'Web'],
  },
  {
    slug: 'cyberos',
    issue: '006',
    title: 'CyberOS',
    kicker: 'One case, every surface',
    dimension: 'D-02 SIGNAL',
    categories: ['Security / AI', 'Full-stack Systems'],
    color: '#8b5cff',
    cover: '/work/gen/cyberos.svg',
    coverArt: '',
    year: '2026',
    role: 'Hackathon build · FastAPI, Zeek, Redpanda, XGBoost, Next.js',
    logline: 'Multimodal cyber-fraud investigation for AITAM HackSprint 2.0 (PS#5): URLs, email, SMS and QR codes correlated into one entity graph and one explainable case.',
    stack: ['FastAPI', 'Playwright sandbox', 'Zeek', 'Redpanda', 'XGBoost', 'MongoDB', 'Redis', 'Next.js'],
    href: 'https://github.com/hotaro6754/CYBER-OS',
  },
  {
    slug: 'ideaspace',
    issue: '007',
    title: 'IdeaSpace',
    kicker: 'Build in public. Earn your rank.',
    dimension: 'D-02 SIGNAL',
    categories: ['Digital Products', 'Full-stack Systems'],
    color: '#ff4fa3',
    cover: '/work/gen/ideaspace.svg',
    coverArt: '',
    year: '2026',
    role: 'Product & full-stack · Next.js, Prisma, workers',
    logline: 'A campus innovation platform for the CS department: idea briefs with a health score, demand-driven workshops, a verified proof wall, postmortems you can fork, and five earned tiers.',
    stack: ['Next.js', 'TypeScript', 'Prisma', 'Tailwind', 'Vitest', 'Worker queue'],
    href: 'https://github.com/hotaro6754/Ideaspace',
  },
  {
    slug: 'zeroslop',
    issue: '008',
    title: 'ZeroSlop',
    kicker: 'Written is not working',
    dimension: 'D-02 SIGNAL',
    categories: ['Security / AI', 'Developer Tools'],
    color: '#c6ff3d',
    cover: '/work/gen/zeroslop.svg',
    coverArt: '',
    year: '2026',
    role: 'Author · methodology and prompt pipeline',
    logline: 'A development method you clone into your IDE: quality gates, self-scoring and codebase grounding, so an AI stops calling unwired work done.',
    stack: ['Claude', 'GPT-4', 'Gemini', 'Cursor', 'Markdown pipeline'],
    href: 'https://github.com/hotaro6754/ZeroSlop',
  },
];

export const more: { title: string; note: string; href: string }[] = [];

export const powers = [
  { k: 'Motion design', sfx: 'THWIP!', d: 'Three films directed in ten days: storyboards, transition studies, cue sheets, cut after cut.' },
  { k: 'Art direction', sfx: 'KRAK!', d: 'One hue per world. Showrooms, products and films given a visual voice.' },
  { k: 'Interface design', sfx: 'ZIP!', d: 'The Qyverix ecosystem: studio site, mail, operations and BusinessOS.' },
  { k: 'Creative development', sfx: 'FWOOSH!', d: 'GSAP, Motion, Lenis, WebGL and shaders. This site is the proof.' },
  { k: 'Full-stack systems', sfx: 'BZZT!', d: 'Event platforms in PHP, BusinessOS on NestJS + Prisma, the RCMExcel platform on Next.js.' },
  { k: 'Security & AI tools', sfx: 'SNIKT!', d: 'CyberOS, MaskGuard and ZeroSlop: judgement built into tools.' },
];
