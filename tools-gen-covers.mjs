// Original vector cover art for issues without screenshots. Deterministic.
import { writeFileSync } from 'node:fs';
let s = 6754; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const W = 800, H = 1200;

// CyberOS: one case, many surfaces, correlated into an entity graph (reads as a web)
{
  s = 51;
  const cx = 400, cy = 560;
  const labels = ['URL', 'SMS', 'EMAIL', 'QR', 'DOMAIN', 'IP', 'DNS', 'ZEEK', 'XGBOOST', 'SANDBOX', 'TLS', 'WHOIS'];
  const ring = (r, n, off) => Array.from({ length: n }, (_, i) => { const a = off + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r * (0.92 + rnd() * 0.16), cy + Math.sin(a) * r * 1.12 * (0.92 + rnd() * 0.16)]; });
  const r1 = ring(150, 6, 0.3), r2 = ring(290, 12, 0.05), r3 = ring(430, 18, 0.2);
  let e = '';
  const line = (a, b, w, c, o) => (e += `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${((a[0] + b[0]) / 2 + (rnd() - 0.5) * 30).toFixed(1)} ${((a[1] + b[1]) / 2 + (rnd() - 0.5) * 30).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`);
  r1.forEach((p) => line([cx, cy], p, 2.4, '#f3ecdd', 0.9));
  r2.forEach((p, i) => { line(r1[Math.floor(i / 2)], p, 1.6, '#f3ecdd', 0.7); line(p, r2[(i + 1) % 12], 1, '#f3ecdd', 0.35); });
  r3.forEach((p, i) => { line(r2[Math.floor(i / 1.5)], p, 1, '#8b5cff', 0.8); if (i % 2) line(p, r3[(i + 1) % 18], 0.8, '#8b5cff', 0.4); });
  // the threat path, in red
  const path = [[cx, cy], r1[2], r2[5], r3[8]];
  let red = ''; for (let i = 0; i < path.length - 1; i++) red += `<path d="M${path[i][0]} ${path[i][1]} L${path[i + 1][0]} ${path[i + 1][1]}" stroke="#e5202e" stroke-width="7"/>`;
  const node = (p, r, f, st = '#0b0a0c') => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${f}" stroke="${st}" stroke-width="3"/>`;
  const nodes = [...r3.map((p) => node(p, 6, '#8b5cff')), ...r2.map((p, i) => node(p, 11, i === 5 ? '#e5202e' : '#f3ecdd')), ...r1.map((p, i) => node(p, 17, i === 2 ? '#e5202e' : '#f3ecdd'))].join('');
  const tags = r2.map((p, i) => `<text x="${(p[0] + 16).toFixed(1)}" y="${(p[1] - 14).toFixed(1)}" fill="${i === 5 ? '#ffe600' : '#f3ecdd'}" font-family="IBM Plex Mono, monospace" font-size="15" letter-spacing="2">${labels[i]}</text>`).join('');
  const scan = Array.from({ length: 120 }, (_, i) => `<rect y="${i * 10}" width="${W}" height="1" fill="#8b5cff" opacity="0.08"/>`).join('');
  writeFileSync('public/work/gen/cyberos.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><radialGradient id="g" cx="50%" cy="47%" r="60%"><stop offset="0" stop-color="#2a1260"/><stop offset="1" stop-color="#0b0a0c"/></radialGradient>
<pattern id="d" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="1.6" fill="#8b5cff" opacity="0.35"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#d)" opacity="0.6"/>${scan}
<g fill="none" stroke-linecap="round">${e}${red}</g>${nodes}
<circle cx="${cx}" cy="${cy}" r="46" fill="#e5202e" stroke="#0b0a0c" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="70" fill="none" stroke="#e5202e" stroke-width="2" stroke-dasharray="6 8"/>
<text x="${cx}" y="${cy + 7}" text-anchor="middle" fill="#f3ecdd" font-family="Anton, Impact, sans-serif" font-size="24" letter-spacing="1">CASE</text>
${tags}
<text x="40" y="120" fill="#ffe600" font-family="IBM Plex Mono, monospace" font-size="16" letter-spacing="3">VERDICT · HIGH RISK · 0.94</text>
<text x="40" y="146" fill="#f3ecdd" opacity="0.6" font-family="IBM Plex Mono, monospace" font-size="13" letter-spacing="3">MESSAGE ▸ URL ▸ SITE ▸ INFRA ▸ NETWORK</text>
</svg>`);
}

// IdeaSpace: the status pipeline as a climbing stair of tiers
{
  const tiers = ['INITIATE', 'BUILDER', 'ARCHITECT', 'VISIONARY', 'LEGEND'];
  const cols = ['#f3ecdd', '#ffd1e6', '#ff8fc4', '#ff4fa3', '#e5202e'];
  let steps = '';
  tiers.forEach((t, i) => {
    const x = 40 + i * 150, h = 180 + i * 150, y = H - 60 - h;
    steps += `<rect x="${x}" y="${y}" width="150" height="${h}" fill="${cols[i]}" stroke="#0b0a0c" stroke-width="6"/>`;
    steps += `<text x="${x + 75}" y="${y + 44}" text-anchor="middle" fill="#0b0a0c" font-family="Anton, Impact, sans-serif" font-size="30">0${i + 1}</text>`;
    steps += `<text transform="translate(${x + 86} ${y + 70}) rotate(90)" fill="#0b0a0c" font-family="IBM Plex Mono, monospace" font-size="17" letter-spacing="4">${t}</text>`;
  });
  const pipe = ['DRAFT', 'DISCOVERY', 'BUILDING', 'SHIPPED'];
  let chips = '';
  pipe.forEach((p, i) => { const x = 40 + i * 182; chips += `<rect x="${x}" y="150" width="166" height="44" fill="${i === 3 ? '#ffe600' : '#0b0a0c'}" stroke="#0b0a0c" stroke-width="4"/><text x="${x + 83}" y="179" text-anchor="middle" fill="${i === 3 ? '#0b0a0c' : '#f3ecdd'}" font-family="IBM Plex Mono, monospace" font-size="15" letter-spacing="2">${p}</text>`; if (i < 3) chips += `<path d="M${x + 166} 172 l16 0" stroke="#0b0a0c" stroke-width="4"/>`; });
  // proof marks: ticks raining up the stairs
  s = 9; let ticks = '';
  for (let k = 0; k < 34; k++) { const x = 60 + rnd() * 680, y = 260 + rnd() * 380; ticks += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l8 9 l16 -20" stroke="#0b0a0c" stroke-width="4" fill="none" opacity="${(0.25 + rnd() * 0.6).toFixed(2)}"/>`; }
  writeFileSync('public/work/gen/ideaspace.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><pattern id="d" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="5" cy="5" r="2.1" fill="#ff4fa3" opacity="0.45"/></pattern>
<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 L0 0 0 40" fill="none" stroke="#0b0a0c" stroke-opacity="0.08" stroke-width="2"/></pattern></defs>
<rect width="${W}" height="${H}" fill="#fff4f9"/><rect width="${W}" height="${H}" fill="url(#grid)"/><rect width="${W}" height="${H}" fill="url(#d)" opacity="0.55"/>
<text x="40" y="120" fill="#0b0a0c" font-family="IBM Plex Mono, monospace" font-size="16" letter-spacing="3">BUILD IN PUBLIC · PROVE YOUR WORK</text>
${chips}${ticks}${steps}
<rect x="0" y="${H - 60}" width="${W}" height="60" fill="#0b0a0c"/>
</svg>`);
}
console.log('ok');
