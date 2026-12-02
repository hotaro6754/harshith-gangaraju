// Case-study blocks. Facts trace to repository files and production folders; owner-reported
// numbers are labelled as such. Each project gets its own sequence of blocks (no shared template order).
export type Block =
  | { t: 'film'; id: string; src: string; poster: string; title: string; duration: string }
  | { t: 'story'; kicker: string; h: string; body: string[] }
  | { t: 'stats'; items: [string, string][]; note?: string }
  | { t: 'panels'; h?: string; layout?: 'grid' | 'strip' | 'spread'; items: { src: string; cap: string; wide?: boolean }[] }
  | { t: 'shots'; h: string; items: { src: string; tc: string; name: string }[] }
  | { t: 'notes'; h: string; items: { src: string; tc: string; note: string; fix: string }[] }
  | { t: 'versions'; h: string; items: [string, string, string, string][] }
  | { t: 'rejected'; h: string; items: [string, string][] }
  | { t: 'flow'; h: string; steps: { k: string; d: string }[] }
  | { t: 'code'; h: string; where: string; code: string; note?: string }
  | { t: 'claims'; h: string; items: [string, string][] }
  | { t: 'credits'; items: [string, string][] };

const R = (n: number) => `/work/film/rcm/shot-${String(n).padStart(2, '0')}.webp`;
const rcmShots: [string, string][] = [
  ['00:00', 'Statement'], ['00:02', 'Push-through'], ['00:03', 'Ten stages'], ['00:06', 'Arrow zoom-through'], ['00:08', 'Follow one claim'],
  ['00:12', 'It breaks'], ['00:14', 'Know why'], ['00:16', 'In order'], ['00:19', 'Wrote it down'], ['00:21', 'Into the site'],
  ['00:26', 'RCM Foundation'], ['00:30', 'Learn. Practise. Prove.'], ['00:33', 'How a course moves'], ['00:36', 'Three levels'], ['00:40', 'One revenue cycle'],
  ['00:45', 'Beginner to leader'], ['00:48', 'The mark builds'], ['00:51', 'RCMExcel'], ['00:54', 'Curtain and hold'],
];
const credit = 'Creative, art & motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP).';

export const cases: Record<string, Block[]> = {
  rcmexcel: [
    { t: 'film', id: 'rcm', src: '/films/rcmexcel.mp4', poster: '/work/film/rcm/poster.webp', title: 'RCMExcel launch film', duration: '57.5 s' },
    { t: 'story', kicker: 'The problem', h: 'Invisible work, made visible.', body: ['Healthcare revenue-cycle work happens between a visit and a payment, in ten stages nobody outside the field sees. RCMExcel teaches it.', 'The film follows one illustrative claim through the ten published stages, lets it break at coding, and shows why someone has to know why. No prices, no invented numbers; every figure comes from rcmexcel.com.'] },
    { t: 'stats', items: [['23', 'reference films taken apart'], ['11,363', 'frames on contact sheets'], ['3', 'concepts, one chosen'], ['24', 'shots on 4 storyboards'], ['8', 'motion prototypes'], ['104', 'sound cues on motion events']], note: 'Made 22–23 Nov 2026. Animatic stage: the score is a synthesized placeholder.' },
    { t: 'panels', h: 'Boards before frames', layout: 'spread', items: [1, 2, 3, 4].map((n) => ({ src: `/work/process/rcm-board-0${n}.webp`, cap: `Storyboard ${n} of 4`, wide: true })) },
    { t: 'shots', h: 'Nineteen shots, one claim', items: rcmShots.map(([tc, name], i) => ({ src: R(i + 1), tc, name })) },
    { t: 'panels', h: 'Transition studies', layout: 'strip', items: ['iris-push-through', 'arrow-zoom-through', 'type-camera-snap', 'curtain-to-lockup'].map((n) => ({ src: `/work/process/rcm-trans-${n}.webp`, cap: n.replace(/-/g, ' '), wide: true })) },
    { t: 'rejected', h: 'Left on the cutting-room floor', items: [['Dark acrylic claim-sheet HUD opening', 'Generic sci-fi UI, off-brand'], ['Multi-colour blob backgrounds', 'Read as slop'], ['Ending on a website screenshot', 'Ends on the clean lock-up instead']] },
    { t: 'story', kicker: 'The platform', h: 'Four portals, one data layer.', body: ['Behind the film is the RCMExcel platform: the public site, a learner portal, an admin control centre and a vendor portal on one data layer, with a written security review and test plan. It holds training data only; never real patient, provider or payer data.', 'Next.js 15 · React 19 · Prisma 7 · MariaDB · Better Auth · GSAP · Motion.'] },
    { t: 'panels', layout: 'grid', items: [{ src: '/work/rcms/home.webp', cap: 'rcmexcel.com · home', wide: true }, { src: '/work/rcms/learning-paths.webp', cap: 'Learning paths' }, { src: '/work/rcms/course-foundation.webp', cap: 'RCM Foundation course' }] },
    { t: 'credits', items: [['Film', credit], ['Platform', 'Design and engineering, hotaro6754/rcms (with AI-assisted commits)'], ['Fonts', 'Newsreader, Geist, IBM Plex Mono (SIL OFL)']] },
  ],

  qyverix: [
    { t: 'film', id: 'qyx', src: '/films/qyverix.mp4', poster: '/work/film/qyx/poster.webp', title: 'Qyverix brand film', duration: '71.7 s' },
    { t: 'story', kicker: 'The brief', h: 'One studio. One gold trace.', body: ['Websites, CMS, Cloud, Mail, Learn and BusinessOS: many products, one studio. The film keeps a single gold trace running through all of them, on real product screens.', 'Rendered at 120 fps and blended four subframes per frame for real motion blur, then delivered at 1080p60.'] },
    { t: 'versions', h: 'Seven cuts in one evening', items: [['v1', '19:26', '83.3 s', 'First full cut'], ['v2', '20:21', '80.4 s', 'Mock UIs replaced with real product screens'], ['v3', '20:41', '77.4 s', 'Outro Q slow-turn and push-in'], ['v4', '20:56', '71.7 s', 'Re-paced to final length'], ['v5', '21:06', '71.7 s', 'Score, recorded SFX, real BusinessOS dashboard'], ['v6', '21:15', '71.7 s', 'Sound pass'], ['v7', '21:21', '71.7 s', 'Final; rebuilt at 60 fps 21:29']] },
    { t: 'notes', h: 'Fourteen notes on cut one', items: [
      ['00:03', 'Q isn’t rendered well', 'Rebuilt around the gold 3D Q', 'v1-t2'], ['00:08', 'Mock UIs', 'Real product screens', 'v1-t8_5'], ['00:15', 'Slow typing', 'Cut', 'v1-t15'], ['00:22', '“Spin”', 'Mask / blend transition', 'v1-t22'],
      ['00:24', 'Text unreadable', 'Fewer, larger, slower pills', 'v1-t24'], ['00:26', 'Graph has no meaning', 'Caption added', 'v1-t26_5'], ['00:28', 'Forceful swaps', 'Blur-slide crossfade', 'v1-t28_5'], ['00:30', 'Flying logo', 'Removed', 'v1-t30'],
      ['00:45', 'Delay before the dive', 'Drift cut', 'v1-t45'], ['00:47', 'Cloud off-theme', 'cloud.qyverix.in theme', 'v1-t47'], ['00:52', 'Mail off-theme', 'Webmail navy + mascot', 'v1-t52'], ['00:58', 'Carousel: mock, blurry', 'Removed', 'v1-t58'],
      ['01:04', 'Ribbon not smooth', 'Eased, no ghosting', 'v1-t64'], ['01:21', 'Outro “so bad”', 'Gold Q lock-up + CTA', 'v1-t81'],
    ].map(([tc, note, fix, f]) => ({ tc, note, fix, src: `/work/film/qyx/${f}.webp` })) },
    { t: 'panels', h: 'The products in the film', layout: 'grid', items: [{ src: '/work/product/bos-dash.webp', cap: 'BusinessOS · dashboard', wide: true }, { src: '/work/product/bos-kot-board.webp', cap: 'Kitchen board' }, { src: '/work/product/bos-pharma-expiry.webp', cap: 'Pharmacy expiry' }, { src: '/work/product/webmail-app.webp', cap: 'Qyverix Mail' }, { src: '/work/product/private-signin.webp', cap: 'Private · sign-in only shown' }] },
    { t: 'film', id: 'bos', src: '/films/businessos.mp4', poster: '/work/film/bos/poster.webp', title: 'BusinessOS launch film', duration: '45 s · 4K' },
    { t: 'claims', h: 'Every claim, traced to code', items: [['Scan → the bill fills; stock moves in the same transaction', 'views/sales.js · sales.service.ts stock.move'], ['Kitchen tickets: amber at 10 min, red at 20', 'views/kot.js · ageClass'], ['First-expiry-first-out; expired batches skipped', 'pharmacy.service.ts · consumeFefo'], ['Ctrl K across products, customers, invoices', 'assets/js/search.js']] },
    { t: 'code', h: 'The rule behind “every ticket shows its age”', where: 'qyverix-in/BusinessOS · assets/js/views/kot.js · team repository', code: "function ageClass(mins) {\n  if (mins >= 20) return 'late';\n  if (mins >= 10) return 'slow';\n  return '';\n}" },
    { t: 'credits', items: [['Films', credit], ['Ecosystem', 'Redesign and visual experience (owner’s account; per-screen authorship to confirm)'], ['BusinessOS', 'Team repository: Amara Dhanush Kumar, hotaro6754 and others'], ['Music', 'Brand film score pending licence before public release']] },
  ],

  avirbhav: [
    { t: 'story', kicker: 'The problem', h: 'A whole department, one evening, one gate.', body: ['Avirbhav 2K26 needed every student registered once, verified fast and let in by volunteers with phones, without a single paper list.', 'The portal is built for Lendi CSE by Qyverix: Gmail OTP sign-in, roll-number parsing, a lock so each registration number exists once, a review step, an animated pass, and a volunteer scanner.'] },
    { t: 'flow', h: 'The path every student takes', steps: [{ k: 'OTP sign-in', d: 'Gmail SMTP sends a six-digit code' }, { k: 'Roll number', d: 'Parsed and normalised; unique registration lock' }, { k: 'Review', d: 'Explicit confirmation before anything is saved' }, { k: 'Pass', d: 'Front/back credential, server-made QR, meal preference' }, { k: 'Scanner', d: 'Volunteers validate passes on their phones' }, { k: 'Roles', d: 'RBAC and duty rosters for volunteers and admins' }] },
    { t: 'stats', items: [['2,000+', 'students it was planned for'], ['40+', 'volunteers'], ['979', 'people active at the freshers’ event']], note: 'Numbers are Harshith’s account of the event; they are not independently measured and do not mean 979 simultaneous connections.' },
    { t: 'code', h: 'Fixing what people actually type', where: 'qyverix-in/avirbhav-2k26 · app/core/RollParser.php', code: "public static function fixEmail(string $raw): array\n{\n    $e = strtolower(trim($raw));\n    $e = preg_replace('/^mailto:/', '', $e) ?? $e;\n    $e = preg_replace('/\\s+/', '', $e) ?? $e;\n    $e = str_replace([',', ';', '(at)', '[at]'], ['.', '.', '@', '@'], $e);\n    $e = preg_replace('/@+/', '@', $e) ?? $e;", note: 'Students type “name(at)gmail,com”. The portal forgives it.' },
    { t: 'panels', h: 'The event’s own art', layout: 'grid', items: [{ src: '/work/avirbhav/dancer-hero.webp', cap: 'Hero art' }, { src: '/work/avirbhav/stage-red-1100.webp', cap: 'Stage' }, { src: '/work/avirbhav/ticket-backdrop.webp', cap: 'Pass backdrop', wide: true }] },
    { t: 'credits', items: [['Design, architecture & engineering', 'hotaro6754 (20 of 21 commits)'], ['Stack', 'PHP 8 · MySQL · Endroid QR · html5-qrcode'], ['Client', 'Lendi Institute of Engineering and Technology, CS Department']] },
  ],

  'living-lines': [
    { t: 'story', kicker: 'The brief', h: 'Surfaces that redefine spatial flow.', body: ['Living Lines sells luxury surfaces and bathware in Visakhapatnam. The direction keeps the product in a dark, quiet showroom and lets one warm accent and a serif italic carry the voice.'] },
    { t: 'panels', layout: 'spread', items: [{ src: '/work/visual/living_0.webp', cap: 'Homepage', wide: true }, { src: '/work/visual/living_1.webp', cap: 'Curated collections', wide: true }, { src: '/work/visual/living_2.webp', cap: 'Brand marquee', wide: true }] },
    { t: 'credits', items: [['Design vision & visual direction', 'Harshith Gangaraju'], ['Build', 'Qyverix team: Next.js 16, GSAP, Lenis, Prisma (repository led by Amara Dhanush Kumar)']] },
  ],

  'bandhan-ceramics': [
    { t: 'story', kicker: 'The brief', h: 'International quality. Indian price.', body: ['A ceramics and sanitaryware brand told in two lines and one warm red. The type does the selling; the product stays in the room.'] },
    { t: 'panels', layout: 'spread', items: [{ src: '/work/visual/bandhan_0.webp', cap: 'Homepage', wide: true }, { src: '/work/visual/bandhan_1.webp', cap: 'Numbers band', wide: true }, { src: '/work/visual/bandhan_2.webp', cap: 'Categories', wide: true }] },
    { t: 'credits', items: [['Design vision', 'Harshith Gangaraju'], ['Build', 'Qyverix team']] },
  ],

  cyberos: [
    { t: 'story', kicker: 'The problem', h: 'Can I trust this, and why?', body: ['A suspicious message moves across surfaces: message, link, website, infrastructure, network. Most tools judge one of those in isolation and hand back a verdict with no reasons.', 'CyberOS keeps one evidence model across every surface and correlates what it finds into a single explainable case. Built for AITAM College HackSprint 2.0, problem statement 5: Cyber Shield.'] },
    { t: 'flow', h: 'From a pasted link to a case', steps: [{ k: 'Submit', d: 'URL, email, SMS, QR code or page content' }, { k: 'Scan', d: 'Lexical and heuristic checks: patterns, entropy, look-alikes' }, { k: 'Sandbox', d: 'Playwright opens the page in isolation, SSRF-protected' }, { k: 'Network', d: 'Zeek logs stream through Redpanda into an XGBoost worker' }, { k: 'Correlate', d: 'Signals join an entity graph through the Evidence Fabric' }, { k: 'Case', d: 'One explainable verdict in a Next.js SOC dashboard' }] },
    { t: 'stats', items: [['5', 'input surfaces'], ['4', 'detection engine families'], ['1', 'case per incident']], note: 'Counts from the project README; the engines are lexical/heuristic, tabular ML, threat-intelligence reputation and web sandboxing.' },
    { t: 'claims', h: 'Why it is not one black box', items: [['No single point of failure, not even an external LLM', 'README · layered detection engines'], ['Network behaviour scored on 5-second aggregated windows', 'README · Network Behavior Engine'], ['Findings stored as cases, state kept in Redis', 'README · Data & Correlation'], ['Sandbox protected against server-side request forgery', 'README · Playwright Web Sandbox']] },
    { t: 'credits', items: [['Build', 'Hackathon project, hotaro6754/CYBER-OS'], ['Stack', 'FastAPI · Playwright · Zeek · Redpanda · XGBoost · MongoDB · Redis · Next.js']] },
  ],

  ideaspace: [
    { t: 'story', kicker: 'The problem', h: 'Ideas die in group chats.', body: ['On campus, ideas live in messages buried within a day, forms nobody checks twice and hallway plans that go nowhere. Builders have no way to prove they finished anything.', 'IdeaSpace gives Lendi a place where student ideas find builders, projects get finished, workshops run on demand, and the proof that the work was real stays visible.'] },
    { t: 'flow', h: 'An idea’s life', steps: [{ k: 'Draft', d: 'A full brief: problem, solution, skills needed, track' }, { k: 'Discovery', d: 'A 0–100 health score ranks clear, complete ideas higher' }, { k: 'Building', d: 'Teammates join; the Forge schedules workshops by demand' }, { k: 'Shipped', d: 'Proof Wall: GitHub evidence and demos, verified by faculty or mentors' }, { k: 'Archived', d: 'A postmortem is required; anyone can fork and adopt the idea' }] },
    { t: 'stats', items: [['5', 'earned tiers, Initiate to Legend'], ['4,000+', 'points to reach Legend'], ['0–100', 'idea health score']], note: 'From the project README. Every point event is logged with its reason.' },
    { t: 'credits', items: [['Product & full-stack', 'hotaro6754/Ideaspace'], ['Stack', 'Next.js · TypeScript · Prisma · Tailwind · Vitest · background worker']] },
  ],

  zeroslop: [
    { t: 'story', kicker: 'The problem', h: 'Every demo broke when it mattered.', body: ['Three hackathons, every project vibe-coded, and every demo failed in front of the judge. Not because the AI could not build, but because it had no judgement about what it built: it shipped, called things done and moved on.', 'ZeroSlop is the gate between “written” and “actually works”: a methodology you clone into your IDE so the assistant runs a full pipeline on everything it makes.'] },
    { t: 'rejected', h: 'What it catches before the judge does', items: [['Forms that submit to nowhere', 'No handler, no database write'], ['Backend and frontend never wired', 'Both built, never connected'], ['localhost hardcoded in config', 'Works on one machine only'], ['Fake leaderboard numbers', 'The table was never created'], ['API keys in the frontend', 'Visible in devtools'], ['No error states', 'Failures look like success']] },
    { t: 'flow', h: 'Two pastes', steps: [{ k: 'Load', d: 'The method loads into your AI session' }, { k: 'Ground', d: 'Your codebase loads; the model works from real files' }, { k: 'Gate', d: 'Quality gates run on everything it builds' }, { k: 'Score', d: 'The model scores its own work before calling it done' }] },
    { t: 'credits', items: [['Author', 'hotaro6754/ZeroSlop (MIT)'], ['Works with', 'Claude · GPT-4 · Gemini · Cursor']] },
  ],
};
