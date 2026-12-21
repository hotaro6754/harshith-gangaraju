// What Harshith loves, in his own words. Each one floats in the sky as its own object and opens a
// card made for it (a music player, ticket stubs, a manga shelf, a character select...). Titles and
// names only: no lyrics, no posters, no album art.
export interface Interest {
  id: string;
  sprite: string; // /taste/<sprite>.webp
  name: string;
  line: string;
  x: number; y: number; z: number; r: number; // sky position: % of viewport, depth 0 near … 1 far, tilt
}

export const interests: Interest[] = [
  { id: 'music', sprite: 'player', name: 'Music', line: 'Every genre. If it’s good, I’ll listen.', x: 24, y: 36, z: 0.1, r: -8 },
  { id: 'films', sprite: 'tickets', name: 'Films & shows', line: 'Antiheroes, bent time, and endings that hurt.', x: 76, y: 30, z: 0.2, r: 8 },
  { id: 'anime', sprite: 'manga', name: 'Anime & manga', line: 'The shelf I’d save first.', x: 30, y: 70, z: 0.31, r: 6 },
  { id: 'games', sprite: 'crt', name: 'Games', line: 'Where I learned feel: input, feedback, timing.', x: 70, y: 68, z: 0.42, r: -10 },
  { id: 'design', sprite: 'bezier', name: 'Design & motion', line: 'The words I design by, and the work that taught me.', x: 18, y: 48, z: 0.53, r: 10 },
  { id: 'sketch', sprite: 'sketch', name: 'Sketchbook', line: 'Blue ballpoint. No pencil, no undo.', x: 70, y: 20, z: 0.585, r: 4 },
  { id: 'ai', sprite: 'gate', name: 'AI & ZeroSlop', line: 'AI that finishes the job, or says it didn’t.', x: 82, y: 50, z: 0.64, r: -6 },
  { id: 'break', sprite: 'tinker', name: 'Breaking & rebuilding', line: 'Don’t just use it. Understand it. Break it. Then build it better.', x: 36, y: 28, z: 0.75, r: 12 },
  { id: 'tools', sprite: 'keycaps', name: 'Tools', line: 'What’s open on my screen most days.', x: 64, y: 76, z: 0.85, r: -8 },
  { id: 'photo', sprite: 'camera', name: 'Photography', line: 'Framing, light, and what to leave out of the shot.', x: 50, y: 44, z: 0.96, r: -12 },
];

// his own photos, date stamps cropped off the frame and set as type instead. Two near-duplicates of
// these frames (9 and 12 have twins) stay out: the card is about what to leave out.
export const photos = [
  { n: 14, when: '11 Jan 2026 · 06:55', alt: 'Sunrise over the sea, foam catching the light', tall: true },
  { n: 12, when: '11 Jan 2026 · 07:02', alt: 'The sun just above the horizon, waves rolling in', tall: true },
  { n: 11, when: '11 Jan 2026 · 07:16', alt: 'Overcast morning over a rocky shore' },
  { n: 9, when: '29 Sep 2025 · 07:49', alt: 'Green meadow running to dunes under a pale sun' },
  { n: 8, when: '19 Oct 2025 · 12:24', alt: 'Towering cumulus over a campus road' },
  { n: 16, when: '7 Aug 2025 · 14:00', alt: 'Storm clouds over a wide field and a rocky hill' },
  { n: 17, when: '6 Jul 2025 · 16:33', alt: 'Curved red steps of an open-air amphitheatre on a lawn' },
  { n: 18, when: 'Undated', alt: 'Bright clouds over a curved white building' },
  { n: 15, when: '15 Sep 2025 · 14:39', alt: 'Macro of a white Hot Wheels car' },
];

// his blue-ballpoint drawings, signed G.Harshith
export const sketches = [
  { n: 1, alt: 'Hooded figure in a heavy coat' },
  { n: 3, alt: 'Figure with a star-patterned head' },
  { n: 4, alt: 'One-eyed hooded figure' },
  { n: 2, alt: 'A bare tree growing out of a stack of books' },
  { n: 6, alt: 'Winged, horned figure among the notes' },
  { n: 5, alt: 'Cartoon face with a goatee' },
  { n: 7, alt: 'Spiky ink scribble creature' },
];

export const music = {
  moods: [
    { name: 'Classical', note: 'for focus', artists: ['Beethoven', 'Mozart', 'Chopin'] },
    { name: 'Indie, late night', note: 'on repeat', artists: ['Arctic Monkeys', 'Cigarettes After Sex', 'Mac DeMarco', 'Radiohead', 'Tame Impala', 'TV Girl', 'The Neighbourhood', 'The Smiths', 'Lord Huron', 'yung kai', 'd4vd'] },
    { name: 'Pop & R&B', note: 'after dark', artists: ['The Weeknd', 'Lana Del Rey'] },
    { name: 'Rap', note: 'loud', artists: ['Eminem', 'Snoop Dogg', 'Dr. Dre', '50 Cent', 'Kanye West', 'Lil Wayne', 'J. Cole', 'Tyler, the Creator', 'XXXTentacion', 'Juice WRLD', 'Nicki Minaj (sometimes)'] },
    { name: 'Party', note: 'and K-pop', artists: ['Sean Paul', 'Pitbull', 'Akon', 'PSY', 'BIGBANG'] },
    { name: 'Anime openings', note: 'skip intro? never', artists: ['Your Lie in April · opening', 'Tokyo Ghoul · opening', 'Tokyo Revengers S2 · White Noise', 'Naruto · Blue Bird'] },
    { name: 'Grunge', note: 'when I was younger', artists: ['Nirvana'] },
  ],
};

export const films = {
  // the thread through all of it, tap one and the matching titles light up
  threads: [
    { id: 'turn', name: 'People who turn', also: 'Same pull as Death Note, Monster and Vinland Saga.' },
    { id: 'time', name: 'Time that bends', also: 'Same pull as Your Name.' },
    { id: 'hurt', name: 'Endings that hurt', also: 'Same pull as Your Lie in April and Oyasumi Punpun.' },
  ],
  shows: [
    { id: 'dexter', title: 'Dexter', kind: 'flip', a: 'Blood-spatter analyst', b: 'Dark Passenger', threads: ['turn'] },
    { id: 'bb', title: 'Breaking Bad', kind: 'arc', a: 'Mr. Chips', b: 'Scarface', threads: ['turn'] },
    { id: 'bcs', title: 'Better Call Saul', kind: 'morph', a: 'Jimmy McGill', b: 'Saul Goodman', threads: ['turn', 'hurt'] },
  ],
  // colour scripts: the palette each film leaves behind (an impression, not stills)
  tickets: [
    { id: 'lalaland', title: 'La La Land', tag: 'Favourite', note: 'Left me in trauma for a week. 😂', seat: 'ROW 1 · SEAT 1', palette: ['#1b2a6b', '#5a3b91', '#f2c230', '#2f8a63', '#e9e2f5'], threads: ['time', 'hurt'] },
    { id: 'interstellar', title: 'Interstellar', tag: 'Sci-fi', toy: 'dilation', seat: 'ROW 7 · SEAT 1', palette: ['#c9b48a', '#6d6252', '#1a1c22', '#d9d2c2', '#3b4a5a'], threads: ['time', 'hurt'] },
    { id: 'inception', title: 'Inception', tag: 'Sci-fi', toy: 'top', seat: 'LEVEL 3', palette: ['#2d3e50', '#8a9aa8', '#c7a36b', '#1b1f26', '#e4e1da'], threads: ['time'] },
    { id: 'tenet', title: 'Tenet', tag: 'Sci-fi', toy: 'invert', seat: 'TES · SEAT TES', palette: ['#0e2a47', '#c2412d', '#f2f2f2', '#4a5d6e', '#111111'], threads: ['time'] },
    { id: 'starwars', title: 'Star Wars', tag: 'Space opera', toy: 'crawl', seat: 'EPISODE IV', palette: ['#05060a', '#f4d03f', '#d9c7a0', '#7a2b1e', '#e8e8e8'], threads: ['turn'] },
    { id: 'notebook', title: 'The Notebook', tag: 'Romance', seat: 'ROW 4 · SEAT 7', palette: ['#c9a36b', '#6f8f6a', '#e8d9b8', '#a8473a', '#40533f'], threads: ['hurt'] },
    { id: 'yourname', title: 'Your Name', tag: 'Romance', toy: 'comet', seat: 'ROW 2 · SEAT 9', palette: ['#20305f', '#e8789f', '#f7c96b', '#86b6e8', '#fbeef3'], threads: ['time'] },
  ] as { id: string; title: string; tag: string; note?: string; toy?: string; seat: string; palette: string[]; threads: string[] }[],
  crime: { id: 'se7en', title: 'Se7en', tag: 'Crime', note: 'That climax. Huge chills.', palette: ['#3a3f2c', '#6b6b4e', '#2a2a26', '#9a8a5a', '#141414'], threads: ['hurt'] },
};

export const shelf = {
  anime: ['Your Lie in April', 'Bleach', 'Death Note', 'Attack on Titan', 'Monster', 'Naruto', 'Tokyo Ghoul', 'Tokyo Revengers'],
  manga: ['Homunculus', 'The Climber', 'Berserk', 'Vinland Saga', 'Vagabond', 'Oyasumi Punpun'],
};

// cover: /taste/covers/<cover>.webp when we have one; tiles without art fall back to type
export const games: { name: string; cover?: string; group: 'fav' | 'kid' }[] = [
  { name: 'Ghost of Tsushima', cover: 'g-got', group: 'fav' },
  { name: 'Elden Ring', cover: 'g-elden', group: 'fav' },
  { name: 'Sekiro', cover: 'g-sekiro', group: 'fav' },
  { name: '007 First Light', cover: 'g-007', group: 'fav' },
  { name: 'Marvel’s Spider-Man', cover: 'g-spidey', group: 'fav' },
  { name: 'Spider-Man: Miles Morales', cover: 'g-miles', group: 'fav' },
  { name: 'Resident Evil (all of it)', cover: 'g-re', group: 'fav' },
  { name: 'GTA San Andreas', cover: 'g-sa', group: 'fav' },
  { name: 'GTA Vice City', cover: 'g-vc', group: 'fav' },
  { name: 'Miniclip flash games', group: 'kid' },
  { name: 'Tekken 3', cover: 'g-tekken3', group: 'kid' },
  { name: 'House of the Dead', cover: 'g-hotd', group: 'kid' },
  { name: 'Need for Speed (all of them)', cover: 'g-nfs', group: 'kid' },
  { name: 'Mortal Kombat', cover: 'g-mk', group: 'kid' },
  { name: 'Street Fighter', cover: 'g-sf', group: 'kid' },
  { name: 'Mario', cover: 'g-mario', group: 'kid' },
  { name: 'Sonic', cover: 'g-sonic', group: 'kid' },
  { name: 'Minecraft', cover: 'g-minecraft', group: 'kid' },
  { name: 'Roblox', cover: 'g-roblox', group: 'kid' },
  { name: 'Call of Duty', cover: 'g-cod', group: 'kid' },
];

export const design = {
  words: [
    { id: 'space', name: 'Negative space', line: 'What I leave out decides what you see.' },
    { id: 'kinetic', name: 'Kinetic typography', line: 'Type that moves only when the meaning does.' },
    { id: 'grid', name: 'Swiss grid & brutalism', line: 'Structure you can see, honesty about how it’s built.' },
    { id: 'ease', name: 'Easing & follow-through', line: 'Nothing real starts or stops at full speed.' },
  ],
  refs: [
    { name: 'Made by Igor', href: 'https://www.madebyigor.com/', note: 'the selected-work cloud' },
    { name: 'Studio Loop', href: 'https://www.studioloop.com.br/', note: 'the name accordion' },
    { name: 'Kononenko Group', href: 'https://kononenkogroup.com/work/', note: 'the work list' },
    { name: 'Spider-Verse', note: 'the look: frame rates, print offsets, halftone' },
    { name: 'Awwwards sites', href: 'https://www.awwwards.com/', note: 'the bar' },
    { name: 'Apple product films', note: 'device choreography' },
    { name: 'Studio motion reels', note: 'Buck, ManvsMachine, Ordinary Folk' },
  ],
  built: [
    { title: 'TONI&GUY Essensuals', href: '/work/toniandguy' },
    { title: 'Living Lines', href: '/work/living-lines' },
    { title: 'Qyverix showcase film', href: '/work/qyverix' },
  ],
};

export const tools = [
  { group: 'Design', items: ['Figma', 'Blender'] },
  { group: 'Motion', items: ['GSAP', 'Motion', 'HyperFrames'] },
  { group: 'Code', items: ['Astro', 'Next.js', 'Python', 'FastAPI'] },
  { group: 'AI', items: ['Claude Code', 'Agents'] },
];

export const builds = {
  ai: [
    { title: 'ZeroSlop', href: 'https://github.com/hotaro6754/ZeroSlop', note: 'Quality gates you clone into your IDE, so an AI stops calling unwired work done.', star: true },
    { title: 'The Company', href: '/work/the-company', note: 'An office of AI specialists with charters, a memory of your verdicts, and an economy.' },
  ],
  break: [
    { title: 'CyberOS', href: 'https://github.com/hotaro6754/CYBER-OS', note: 'Links, email, SMS and QR codes correlated into one explainable fraud case.' },
    { title: 'MaskGuard', href: 'https://github.com/hotaro6754/mask', note: 'Finds sensitive columns and rewrites queries so each role sees only what it may.' },
    { title: 'PS26145 NDR', href: 'https://github.com/hotaro6754/PRSNL', note: 'SIH 2026: network traffic into detection, fused into security cases.' },
  ],
};
