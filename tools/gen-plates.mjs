// Original art plates for Earth-6754: procedural cities, webs and the house spider mark.
// Rendered to JPEG through headless Chromium so the WebGL press can print them.
// usage: node tools/gen-plates.mjs
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 2560, H = 1440;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

function skyline({ seed, w = W, base = H, layers }) {
  const r = rng(seed); let out = '';
  layers.forEach((L) => {
    let x = -40;
    while (x < w + 40) {
      const bw = (60 + r() * 170) * (L.density ?? 1);
      const bh = L.minH + r() * (L.maxH - L.minH);
      const y = base - bh;
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(bh + 4).toFixed(1)}" fill="${L.fill}"/>`;
      const k = r();
      if (k < 0.16) out += `<rect x="${x + bw * 0.3}" y="${y - 40}" width="${Math.min(46, bw * 0.4)}" height="30" rx="5" fill="${L.fill}"/>`;
      else if (k < 0.3) out += `<rect x="${x + bw / 2 - 3}" y="${y - 90}" width="6" height="90" fill="${L.fill}"/>`;
      else if (k < 0.42) out += `<rect x="${x + bw * 0.18}" y="${y - 40}" width="${bw * 0.64}" height="40" fill="${L.fill}"/>`;
      if (L.win) {
        const cols = Math.max(2, Math.floor(bw / 22)), rows = Math.floor(bh / 30);
        for (let c = 0; c < cols; c++) for (let rr = 1; rr < rows; rr++) if (r() < (L.lit ?? 0.26)) {
          const col = Array.isArray(L.win) ? L.win[Math.floor(r() * L.win.length)] : L.win;
          out += `<rect x="${(x + 9 + c * ((bw - 18) / cols)).toFixed(1)}" y="${(y + rr * 30).toFixed(1)}" width="8" height="12" fill="${col}" opacity="${(0.45 + r() * 0.55).toFixed(2)}"/>`;
        }
      }
      x += bw + (L.gap ?? 10) * r();
    }
  });
  return out;
}

function web(cx, cy, R, { spokes = 14, rings = 9, seed = 1, stroke = '#f3ecdd', width = 3, op = 0.8 } = {}) {
  const r = rng(seed); const angs = Array.from({ length: spokes }, (_, i) => (i / spokes) * Math.PI * 2 + (r() - 0.5) * 0.12);
  let d = '';
  angs.forEach((a) => (d += `M${cx} ${cy} L${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)} `));
  for (let k = 1; k <= rings; k++) {
    const rr = (k / rings) * R;
    angs.forEach((a, i) => {
      const b = angs[(i + 1) % spokes] + (i === spokes - 1 ? Math.PI * 2 : 0);
      const p1 = [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr], p2 = [cx + Math.cos(b) * rr, cy + Math.sin(b) * rr];
      const m = (a + b) / 2, sag = rr * 0.86;
      d += `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} Q${(cx + Math.cos(m) * sag).toFixed(1)} ${(cy + Math.sin(m) * sag).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
    });
  }
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${op}" stroke-linecap="round"/>`;
}

// the house mark (same geometry as Emblem.astro), placed at x,y with size s
const mark = (x, y, s, fill, stroke = 'none', sw = 0) => `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})">
<g fill="none" stroke="${fill}" stroke-width="5" stroke-linecap="square"><path d="M44 36 L31 22 L26 5"/><path d="M56 36 L69 22 L74 5"/><path d="M42 44 L22 39 L7 30"/><path d="M58 44 L78 39 L93 30"/><path d="M42 52 L22 59 L9 72"/><path d="M58 52 L78 59 L91 72"/><path d="M44 60 L32 75 L27 95"/><path d="M56 60 L68 75 L73 95"/></g>
<circle cx="50" cy="24" r="7.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><path d="M50 32 C59 32 62 42 60.5 53 C59 66 54.5 76 50 81 C45.5 76 41 66 39.5 53 C38 42 41 32 50 32Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/></g>`;

const dots = (id, color, size = 14, r = 3.2, op = 0.35) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="${color}" opacity="${op}"/></pattern>`;
const rain = (seed, n, color, op, len = 140, ang = 0.28) => { const r = rng(seed); let d = ''; for (let i = 0; i < n; i++) { const x = r() * (W + 600) - 300, y = r() * H; d += `M${x.toFixed(0)} ${y.toFixed(0)} l${(len * ang).toFixed(0)} ${len}`; } return `<path d="${d}" stroke="${color}" stroke-width="2" opacity="${op}"/>`; };

const plates = {
  // hero: a red-night city, a halftone moon, a web anchored in the corner
  hero: `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07060a"/><stop offset=".55" stop-color="#3a0812"/><stop offset="1" stop-color="#e5202e"/></linearGradient>${dots('d', '#0b0a0c', 16, 4.2, 0.5)}
    <radialGradient id="glow" cx="66%" cy="34%" r="40%"><stop offset="0" stop-color="#ff3b4a" stop-opacity=".55"/><stop offset="1" stop-color="#ff3b4a" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>
    <circle cx="1700" cy="470" r="300" fill="#ffe9d6"/><circle cx="1700" cy="470" r="300" fill="url(#d)"/>
    ${web(2560, 0, 1300, { spokes: 12, rings: 11, seed: 7, width: 3, op: 0.55 })}
    ${skyline({ seed: 11, layers: [{ fill: '#5a0d18', minH: 520, maxH: 980, density: 1.1, win: '#ff6b77', lit: 0.12 }] })}
    ${skyline({ seed: 12, layers: [{ fill: '#25060b', minH: 330, maxH: 720, density: 1, win: ['#ffe600', '#00d1ff', '#ff4fa3'], lit: 0.2 }] })}
    ${skyline({ seed: 13, layers: [{ fill: '#0b0a0c', minH: 150, maxH: 420, density: 1.3, win: '#ffe600', lit: 0.16 }] })}
    ${rain(5, 260, '#f3ecdd', 0.12)}
    <rect width="${W}" height="${H}" fill="url(#d)" opacity=".35"/>`,

  // moves: looking straight down from a rooftop; towers converge to a vanishing point
  moves: (() => {
    const r = rng(21); let towers = '';
    const vx = W * 0.62, vy = H * 1.15;
    for (let i = 0; i < 46; i++) {
      const a0 = -Math.PI * 0.95 + (i / 46) * Math.PI * 0.9 + (r() - 0.5) * 0.02, a1 = a0 + 0.012 + r() * 0.03;
      const far = 260 + r() * 340, near = 2200;
      const p = (a, d) => `${(vx + Math.cos(a) * d).toFixed(0)} ${(vy + Math.sin(a) * d).toFixed(0)}`;
      const tone = ['#9ec3ec', '#7aa6dc', '#5c86c4', '#cfe2f7'][Math.floor(r() * 4)];
      towers += `<path d="M${p(a0, far)} L${p(a0, near)} L${p(a1, near)} L${p(a1, far)} Z" fill="${tone}" stroke="#1d3c78" stroke-width="3"/>`;
      if (r() < 0.6) towers += `<path d="M${p(a0, far)} L${p(a1, far)} L${p((a0 + a1) / 2, far - 40)} Z" fill="#1d3c78" opacity=".5"/>`;
    }
    return `<defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dcecff"/><stop offset="1" stop-color="#8db6e8"/></linearGradient>${dots('d', '#1d3c78', 14, 3, 0.35)}</defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/>${towers}<circle cx="${vx}" cy="${vy}" r="520" fill="#0b1a3a"/>
      <path d="M0 220 Q1200 520 2560 120" stroke="#f3ecdd" stroke-width="6" fill="none"/>
      ${rain(8, 140, '#ffffff', 0.35, 260, 0.05)}<rect width="${W}" height="${H}" fill="url(#d)"/>`;
  })(),

  // looks: violet dusk, a halftone sun, pink towers, birds
  looks: (() => {
    const r = rng(31); let birds = '';
    for (let i = 0; i < 26; i++) { const x = 300 + r() * 2000, y = 150 + r() * 600, s = 14 + r() * 30; birds += `<path d="M${x - s} ${y} q${s / 2} ${-s * 0.5} ${s} 0 q${s / 2} ${-s * 0.5} ${s} 0" stroke="#1a0b2e" stroke-width="5" fill="none"/>`; }
    return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0f5c"/><stop offset=".55" stop-color="#7a2a8c"/><stop offset="1" stop-color="#ff6a6a"/></linearGradient>${dots('d', '#1a0b2e', 15, 3.6, 0.4)}</defs>
      <rect width="${W}" height="${H}" fill="url(#sky)"/><circle cx="820" cy="980" r="420" fill="#ffd27a"/><circle cx="820" cy="980" r="420" fill="url(#d)"/>
      ${birds}
      ${skyline({ seed: 32, layers: [{ fill: '#ff8fc4', minH: 420, maxH: 900, density: 1.2, win: '#fff1f7', lit: 0.3, gap: 30 }] })}
      ${skyline({ seed: 33, layers: [{ fill: '#3d1452', minH: 220, maxH: 560, density: 1, win: '#ff8fc4', lit: 0.18 }] })}
      ${skyline({ seed: 34, layers: [{ fill: '#1a0b2e', minH: 90, maxH: 260, density: 1.4 }] })}
      <rect width="${W}" height="${H}" fill="url(#d)" opacity=".5"/>`;
  })(),

  // runs: a deep-blue night grid, lit windows, rain
  runs: `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040f"/><stop offset="1" stop-color="#0b1d5a"/></linearGradient>${dots('d', '#000', 14, 3.4, 0.45)}</defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    ${skyline({ seed: 41, layers: [{ fill: '#0f2a7a', minH: 700, maxH: 1300, density: 1, win: ['#00d1ff', '#9fe8ff'], lit: 0.22 }] })}
    ${skyline({ seed: 42, layers: [{ fill: '#071447', minH: 380, maxH: 900, density: 1.2, win: ['#ffe600', '#00d1ff'], lit: 0.26 }] })}
    ${skyline({ seed: 43, layers: [{ fill: '#02040f', minH: 160, maxH: 460, density: 1.4, win: '#ffe600', lit: 0.1 }] })}
    <path d="M2600 -40 L-60 1180" stroke="#f3ecdd" stroke-width="5" opacity=".75"/>
    ${rain(9, 520, '#9fe8ff', 0.18, 180, 0.3)}<rect width="${W}" height="${H}" fill="url(#d)"/>`,

  // every layer: flat violet print, a giant web, a white strand, the mark
  layer: `<defs>${dots('d', '#1a0b4a', 16, 4.4, 0.5)}${dots('e', '#ffffff', 22, 2.4, 0.25)}</defs>
    <rect width="${W}" height="${H}" fill="#5b1fd6"/><rect width="${W}" height="${H}" fill="url(#d)"/>
    <path d="M0 1440 L2560 0 L2560 520 L780 1440 Z" fill="#7a3cff" opacity=".6"/><path d="M0 1440 L2560 0 L2560 520 L780 1440 Z" fill="url(#e)"/>
    ${web(1950, 520, 1200, { spokes: 16, rings: 12, seed: 51, width: 4, op: 0.45 })}
    <path d="M2600 -60 L1100 1500" stroke="#ffffff" stroke-width="22"/><path d="M2600 -60 L1100 1500" stroke="#e5202e" stroke-width="6" transform="translate(16 10)"/>
    ${mark(1950, 520, 360, '#e5202e', '#0b0a0c', 2.4)}`,

  // inverted: the city hangs from the sky and stands on the ground
  inverted: `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5202e"/><stop offset=".5" stop-color="#2a0710"/><stop offset="1" stop-color="#1f4fff"/></linearGradient>${dots('d', '#000', 14, 3.4, 0.4)}</defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <g transform="translate(0 ${H}) scale(1 -1)">${skyline({ seed: 61, base: H, layers: [{ fill: '#3a0a12', minH: 300, maxH: 620, density: 1.2, win: '#ffe600', lit: 0.16 }] })}</g>
    ${skyline({ seed: 62, layers: [{ fill: '#0b1440', minH: 300, maxH: 620, density: 1.2, win: '#00d1ff', lit: 0.16 }] })}
    ${web(1280, 720, 700, { spokes: 12, rings: 8, seed: 63, width: 3, op: 0.5 })}
    <rect width="${W}" height="${H}" fill="url(#d)"/>`,
};

mkdirSync('public/art', { recursive: true });
const b = await chromium.launch({ executablePath: `${process.env.LOCALAPPDATA}/ms-playwright/chromium-1248/chrome-win64/chrome.exe` });
const p = await b.newPage({ viewport: { width: W, height: H } });
for (const [name, body] of Object.entries(plates)) {
  await p.setContent(`<html><body style="margin:0;background:#000"><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg></body></html>`);
  await p.screenshot({ path: `public/art/${name}.jpg`, type: 'jpeg', quality: 88 });
  console.log('plate', name);
}
await b.close();

// the hanging spider: strand + house mark, used in front of the hero name, in the footer and origin
writeFileSync('public/art/spider-hang.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 1000" width="400" height="1000">
<path d="M200 0 V560" stroke="#f3ecdd" stroke-width="4"/>
${mark(200, 680, 330, '#0b0a0c', '#f3ecdd', 3)}
${mark(200, 680, 300, '#e5202e')}
</svg>`);
console.log('spider-hang.svg');
