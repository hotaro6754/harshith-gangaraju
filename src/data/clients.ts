// Clients and the work done for each. Every line here is a fact from the live sites or from Harshith.
// Screens are real captures; nothing confidential (no operator data, no real mail, no client admin).

import type { Craft } from './units';

export interface Shot { src: string; alt: string; phone?: boolean }
export interface Product {
  id: string;
  name: string;
  url?: string;
  href?: string; // in-site case page
  line: string; // one-sentence what it is
  brief: string;
  did: string;
  why: string;
  stage: { light: string; dark?: string };
  kip: string; // pose
  crafts: Craft[]; // every part of the controller this product needed; the rest are drawn as ghosts
  audit?: string; // set when the whole product was audited again
  shots: Shot[];
  film?: { src: string; poster: string; title: string }[];
}
export interface Client {
  id: string;
  name: string;
  logo?: string;
  mark?: string; // typographic wordmark when no logo
  also: Craft[]; // the other crafts it used
  craft: Craft; // the craft that carried this work; its controller part lands on the folder. Works can share one
  room?: { c: string; dark?: boolean; at?: string; art?: string }; // folder on the home page: sheet colour, light text, picture focus, other picture
  role: string;
  when: string;
  url?: string;
  href?: string;
  title: string; // the chapter headline
  brief: string;
  did: string;
  why: string;
  stage?: string;
  stageAlt?: string;
  note?: string;
  shots: Shot[];
}

const f = (n: string) => `/work/flat/${n}.webp`;
const m = (n: string) => `/work/mock/${n}.webp`;

export const logos = [
  { id: 'qyverix', name: 'Qyverix', src: '/logos/qyverix.webp' },
  { id: 'zodeck', name: 'Zodeck', mark: 'ZODECK' },
  { id: 'living', name: 'Living Lines', src: '/logos/livinglines.webp' },
  { id: 'bandhan', name: 'Bandhan Ceramics', src: '/logos/bandhan.webp' },
  { id: 'toni', name: 'TONI&GUY Essensuals', svg: '/logos/essensuals.svg' },
  { id: 'osb', name: 'Om Sri Balaji Electricals', src: '/logos/osb.webp' },
  { id: 'avirbhav', name: 'Avirbhav 2K26', mark: 'AVIRBHAV 2K26' },
];

export const qyverix = {
  role: 'CTO',
  when: 'May 2026 – now',
  intro: 'Qyverix is a founder-run engineering studio in Visakhapatnam. As CTO I designed and built its products end to end: the studio site, the hosting platform, the server panel, business software, email, and the films that show them.',
  products: [
    {
      id: 'site', name: 'qyverix.in', url: 'https://qyverix.in',
      crafts: ['art', 'flow', 'structure', 'engineering'],
      line: 'The studio’s own site, in two themes: Paper and Ink.',
      brief: 'A studio is judged by its own site before anything else, so the site had to read as proof, not a brochure.',
      did: 'Designed and built qyverix.in: the 3D Q mark, a work-led page flow, and two full themes, Paper and Ink, switchable by the visitor.',
      why: '“Engineering trust. Scaling innovation.” is a claim; the site makes it by being fast, exact and finished in both themes.',
      stage: { light: m('qyverix-light'), dark: m('qyverix-dark') }, kip: 'wave',
      shots: [
        { src: f('qyverix-light'), alt: 'qyverix.in hero, Paper theme' },
        { src: f('qyverix-dark'), alt: 'qyverix.in hero, Ink theme' },
        { src: f('qyverix-studio'), alt: 'qyverix.in studio section, Paper theme' },
        { src: f('qyverix-studio-dark'), alt: 'qyverix.in studio section, Ink theme' },
        { src: f('qyverix-m'), alt: 'qyverix.in on a phone, Paper theme', phone: true },
        { src: f('qyverix-dark-m'), alt: 'qyverix.in on a phone, Ink theme', phone: true },
      ],
    },
    {
      id: 'cloud', name: 'Qyverix Cloud', url: 'https://cloud.qyverix.in', href: '/work/cloud',
      crafts: ['product', 'art', 'flow', 'structure', 'engineering', 'interaction', 'systems'], audit: 'Audited again from end to end: UX, UI and logic.',
      line: 'Hosting from India. Ship in minutes, undo in seconds.',
      brief: 'Deploy from GitHub, point a domain, go live; and when a release goes wrong, put the previous one back with no rebuild and no ticket.',
      did: 'Built the whole product: push-to-deploy, every build kept for rollback, TLS issued and renewed, plans from ₹50, sign-in by emailed code, and Kip, the mascot who carries every empty, error and waiting state.',
      why: 'Hosting is sold on rollback, so the whole product is built around putting the last build back.',
      stage: { light: m('cloud-light'), dark: m('cloud-dark') }, kip: 'happy',
      shots: [
        { src: f('cloud-light'), alt: 'Qyverix Cloud hero, light' },
        { src: f('cloud-dark'), alt: 'Qyverix Cloud hero, dark' },
        { src: f('cloud-kept'), alt: 'Every build is kept' },
        { src: f('cloud-rollback'), alt: 'A release goes wrong: roll back' },
        { src: f('cloud-signin'), alt: 'Sign in with an emailed code, Kip waiting' },
        { src: f('cloud-404-light'), alt: 'The 404 page, Kip: this page isn’t on any build' },
        { src: f('cloud-404-dark'), alt: 'The 404 page in dark' },
        { src: f('cloud-m'), alt: 'Qyverix Cloud on a phone, light', phone: true },
        { src: f('cloud-dark-m'), alt: 'Qyverix Cloud on a phone, dark', phone: true },
      ],
    },
    {
      id: 'os', name: 'BusinessOS', url: 'https://os.qyverix.in', href: '/work/businessos',
      crafts: ['product', 'art', 'flow', 'structure', 'engineering', 'interaction', 'systems'], audit: 'Audited again from end to end: UX, UI and logic.',
      line: 'Billing, stock and records for shops, restaurants, pharmacies, clinics, studios and schools.',
      brief: 'Every small business already runs on paper. Software that asks them to change how they work loses on day one.',
      did: 'Built it so each business type gets the screens that replace its own bill book, KOT pad or register; bring the product list as a spreadsheet, plug in the scanner you own, ring up the first sale.',
      why: 'Each business already has a system on paper; the software should replace that exact bill book, KOT pad or register.',
      stage: { light: m('os') }, kip: 'think',
      shots: [
        { src: f('os-hero'), alt: 'BusinessOS: Run the day, not the paperwork' },
        { src: f('os-problem'), alt: 'The work is fine. The paper isn’t.' },
        { src: f('os-proof'), alt: 'The shelf and the screen agree' },
        { src: f('os-paper'), alt: 'Put the paper down.' },
        { src: f('os-m'), alt: 'BusinessOS on a phone', phone: true },
      ],
    },
    {
      id: 'panel', name: 'Qyverix Panel', href: '/work/panel',
      crafts: ['product', 'structure', 'engineering', 'interaction', 'systems'],
      line: 'The server’s control room: every site, every disk, one room.',
      brief: 'Thirty sites on one machine. A dashboard that shows everything it can measure tells you nothing.',
      did: 'Built the panel: a dashboard that opens on what needs you, push-to-deploy per site with logs and history, storage, mail, databases and access in one place, in light and dark.',
      why: 'A control panel should tell you what needs you, not show you everything it can measure.',
      stage: { light: m('panel-light'), dark: m('panel-dark') }, kip: 'idle',
      shots: [
        { src: f('panel-dark'), alt: 'Panel dashboard, dark: 9 sites answering, four things need you' },
        { src: f('panel-light'), alt: 'Panel dashboard, light' },
        { src: f('panel-login'), alt: 'Panel sign-in: every site, every disk, one room' },
      ],
    },
    {
      id: 'mail', name: 'Qyverix Mail', url: 'https://webmail.qyverix.in',
      crafts: ['product', 'art', 'flow', 'structure', 'engineering', 'interaction', 'systems'], audit: 'Audited again from end to end: UX, UI and logic.',
      line: 'Business email on your own domain, ₹19 a mailbox.',
      brief: 'Teams live in their inbox for eight hours a day; it has to be calm before it is clever.',
      did: 'Built the product and its site: a keyboard-first inbox, installable on every device, with DNS and security records set up for the customer.',
      why: 'Calm, fast, and yours: the inbox gets out of the way, so the work is the loudest thing on screen.',
      stage: { light: m('webmail') }, kip: 'wave',
      shots: [
        { src: f('webmail-hero'), alt: 'Qyverix Mail: Your domain’s email. Calm, fast, and yours.' },
        { src: f('webmail-inbox'), alt: 'The inbox (sample mail)' },
        { src: f('webmail-calm'), alt: 'Calm, quick and out of your way' },
        { src: f('webmail-light'), alt: 'Qyverix Mail product section' },
        { src: f('webmail-m'), alt: 'Qyverix Mail on a phone', phone: true },
      ],
    },
    {
      id: 'reels', name: 'Showcase films',
      crafts: ['art', 'flow'],
      line: 'Creative, art and motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP).',
      brief: 'Products this young have no ad budget; the films had to be made the way the products are: in code.',
      did: 'Directed three films: the Qyverix showcase, the BusinessOS launch film and the RCMExcel film, written as code and rendered frame by frame.',
      why: 'Many products, one studio: a single trace runs through every real product screen.',
      stage: { light: '/work/film/qyx/poster.webp' }, kip: 'happy',
      film: [
        { src: '/films/qyverix.mp4', poster: '/work/film/qyx/poster.webp', title: 'Qyverix · One studio, one trace' },
        { src: '/films/businessos.mp4', poster: '/work/film/bos/poster.webp', title: 'BusinessOS · Launch film' },
        { src: '/films/rcmexcel.mp4', poster: '/work/film/rcm/poster.webp', title: 'RCMExcel · Learner to leader' },
      ],
      shots: [],
    },
  ] as Product[],
};

// how many works the home page shows as folders, after Qyverix
export const HOME = 7;
// Add a work: put it here, strongest first. The home page shows the first few as folders, /work shows them all.
export const clients: Client[] = [
  {
    id: 'toni', craft: 'art', also: ['structure', 'engineering'], room: { c: '#ec7a4f', art: '/work/flat/toni-hero.webp', at: '50% 40%' },
    name: 'TONI&GUY Essensuals', role: 'Concept, art direction, design and build', when: '2026',
    url: 'https://toniandguyvzm.com', href: '/work/toniandguy',
    title: 'A salon site written as a fashion issue.',
    brief: 'The Vizianagaram salon of an international hair brand, which needed to look like the brand, not like a local listing.',
    did: 'Wrote the site as an editorial issue: magazine type, one hot colour, the brand as the protagonist and the local salon as the address. Concept, art direction, design and build.',
    why: 'People book the brand first and the chair second, so the brand leads every page.',
    stage: m('toni'), stageAlt: 'TONI&GUY Essensuals site on a phone in hand',
    note: 'Some imagery is concept art made for the site.',
    shots: [
      { src: f('toni-hero'), alt: 'TONI&GUY Essensuals: the art of your next identity' },
      { src: f('toni-craft'), alt: 'The craft section' },
      { src: f('toni-m'), alt: 'TONI&GUY Essensuals on a phone', phone: true },
    ],
  },
  {
    id: 'living', craft: 'flow', also: ['structure', 'art', 'engineering'], room: { c: '#231712', dark: true, at: '30% 50%' },
    name: 'Living Lines', logo: '/logos/livinglines.webp', role: 'Structure, visual experience, design and web flow', when: '2026',
    url: 'https://livinglines.in', href: '/work/living-lines',
    title: 'Surfaces that redefine spatial flow.',
    brief: 'Visakhapatnam’s premium architectural curator: tiles, luxury bathware and partner brands across three showrooms.',
    did: 'Gave the brand its structure and its way of showing itself: the whole design, the page flow and the web experience, from the night-lit storefront hero to “Ready to curate your space?”. Built and maintained by Qyverix.',
    why: 'A luxury showroom should feel like one online: dark, quiet, and lit by a single warm accent.',
    stage: m('living'), stageAlt: 'Living Lines site on a desk monitor at dusk, city lights through the window',
    shots: [
      { src: f('living-hero'), alt: 'Surfaces that redefine spatial flow' },
      { src: f('living-flow'), alt: 'Living Lines page flow' },
      { src: f('living-collections'), alt: 'Curated collections' },
      { src: f('living-cta'), alt: 'Ready to curate your space?' },
      { src: f('living-footer'), alt: 'Showrooms in Visakhapatnam, Madhurawada and Vizianagaram' },
      { src: f('living-m'), alt: 'Living Lines on a phone', phone: true },
    ],
  },
  {
    id: 'bandhan', craft: 'structure', also: ['art', 'flow', 'interaction'], room: { c: '#d9d2c4', at: '50% 60%' },
    name: 'Bandhan Ceramics', logo: '/logos/bandhan.webp', role: 'Structure, visual experience, design and web flow', when: '2026',
    url: 'https://bandhanceramic.com', href: '/work/bandhan-ceramics',
    title: 'International quality. Indian price.',
    brief: 'Tiles, sanitaryware and faucets across 13 display stores in Telangana and Andhra Pradesh, selling to homes and architects.',
    did: 'Structured the catalogue and designed the whole experience and flow: collections, a catalogue visualiser, showrooms and a city-by-city index, held together by two lines and one warm red.',
    why: 'Two lines and one warm red do the selling; the product stays in the room.',
    stage: m('bandhan'), stageAlt: 'Bandhan Ceramics site on a tablet in a tile showroom',
    shots: [
      { src: f('bandhan-hero'), alt: 'International Quality. Indian Price.' },
      { src: f('bandhan-roof'), alt: 'Everything for your space, under one roof' },
      { src: f('bandhan-footer'), alt: 'Collections, company and 13 showrooms' },
      { src: f('bandhan-m'), alt: 'Bandhan Ceramics on a phone', phone: true },
    ],
  },
  {
    id: 'osb', craft: 'engineering', also: ['art', 'structure', 'flow'], room: { c: '#cfe0f0', at: '88% 60%' },
    name: 'Om Sri Balaji Electricals', logo: '/logos/osb.webp', role: 'Built entirely: design and engineering', when: '2026',
    url: 'https://omsribalajielectrical.in',
    title: 'One counter. One promise.',
    brief: 'An electricals and sanitary house on Gantapalem Road, Ongole, trading since 1962: twelve brands at one counter, run by people who have stood behind it since 1962.',
    did: 'Designed and built the whole site: brands, gallery, catalogues and a WhatsApp-first enquiry flow, set in a quiet serif that sounds like the shop.',
    why: 'A 64-year-old shop does not need a startup’s site. It needs its counter, its brands and its promise, said plainly.',
    stage: m('osb'), stageAlt: 'Om Sri Balaji site on a laptop and phone',
    shots: [
      { src: f('osb-hero'), alt: 'Every brand. Under one roof. For 64 years.' },
      { src: f('osb-promise'), alt: 'One counter. One promise.' },
      { src: f('osb-counter'), alt: 'A home’s entire fit-out, one counter' },
      { src: f('osb-brands'), alt: 'Brands and catalogues' },
      { src: f('osb-m'), alt: 'Om Sri Balaji on a phone', phone: true },
    ],
  },
  {
    id: 'avirbhav', craft: 'interaction', also: ['engineering', 'systems', 'flow', 'art'], room: { c: '#2a0b16', dark: true, at: '55% 45%' },
    name: 'Avirbhav 2K26', mark: 'AVIRBHAV', role: 'Design and engineering, built by Qyverix', when: 'Nov 2026',
    url: 'https://avirbhav2k26.qyverix.in',
    title: 'From inbox to the arena.',
    brief: 'A college CS department’s fest needed registration and an entry gate that could not be gamed.',
    did: 'Gmail OTP sign-in, one digital pass with a QR per roll number, a volunteer scanner with atomic check-in (valid, already scanned, revoked, unregistered), and an admin dashboard with analytics, CSV export, revocation and audit history.',
    why: 'Event day is one shot. The scanner had to answer in one word, and never twice for the same pass.',
    stage: m('avirbhav'), stageAlt: 'Avirbhav 2K26 poster in a bus-shelter lightbox',
    shots: [
      { src: f('avirbhav-hero'), alt: 'Avirbhav 2K26' },
      { src: f('avirbhav-poster'), alt: 'Dance, music, celebrate, vibe' },
      { src: f('avirbhav-flow'), alt: 'From inbox to the arena: verify, register, carry your pass' },
      { src: f('avirbhav-m'), alt: 'Avirbhav 2K26 on a phone', phone: true },
    ],
  },
  {
    id: 'zodeck', craft: 'systems', also: ['engineering'], room: { c: '#0c1330', dark: true },
    name: 'Zodeck Technologies', mark: 'ZODECK', role: 'AI Intern', when: 'Apr 2026 – now',
    title: 'Learning what enterprise software protects.',
    brief: 'An HRMS for Indian payroll and compliance, used at once by super admins, HR, payroll, finance, recruiters, managers, L&D and employees.',
    did: 'Learned how role-based access control decides what each of eight roles may see and do, and how admins run the system day to day. Fixed bugs, introduced the auth module, and studied how enterprise-grade AI systems and workflows are put together.',
    why: 'In enterprise software the permission model is the product: one wrong role and payroll is someone else’s business.',
    note: 'The product is a client’s internal system, so its screens stay private. The matrix is an illustration of RBAC, not Zodeck’s real one.',
    shots: [],
  },
];

// RBAC illustration for Zodeck: roles × modules, 2 = manage, 1 = own/view, 0 = none
export const rbac = {
  modules: ['Payroll', 'Attendance', 'Leave', 'Hiring', 'Reviews', 'Settings'],
  roles: [
    { name: 'Super Admin', p: [2, 2, 2, 2, 2, 2] },
    { name: 'HR Admin', p: [1, 2, 2, 2, 2, 1] },
    { name: 'Payroll', p: [2, 1, 1, 0, 0, 0] },
    { name: 'Finance', p: [1, 0, 0, 0, 0, 0] },
    { name: 'Recruiter', p: [0, 0, 0, 2, 0, 0] },
    { name: 'Manager', p: [0, 1, 2, 1, 2, 0] },
    { name: 'L&D', p: [0, 0, 0, 0, 1, 0] },
    { name: 'Employee', p: [1, 1, 1, 0, 1, 0] },
  ],
};
