// Crisp procedural art: vector city skylines drawn as SVG. Sharp at any size, deterministic per seed.
const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
interface Layer { fill: string; win?: string; minH: number; maxH: number; density: number }

export function skyline(w: number, h: number, { seed = 6754, layers }: { seed?: number; layers: Layer[] }) {
  const r = rng(seed);
  let out = '';
  layers.forEach((L, li) => {
    let x = -20;
    while (x < w + 20) {
      const bw = 28 + r() * 90 * L.density;
      const bh = L.minH + r() * (L.maxH - L.minH);
      const y = h - bh;
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${L.fill}"/>`;
      const k = r();
      if (k < 0.18) {
        const tx = x + bw * 0.3, tw = Math.min(26, bw * 0.4);
        out += `<rect x="${tx}" y="${y - 22}" width="${tw}" height="16" rx="3" fill="${L.fill}"/><rect x="${tx + 3}" y="${y - 6}" width="2" height="6" fill="${L.fill}"/><rect x="${tx + tw - 5}" y="${y - 6}" width="2" height="6" fill="${L.fill}"/>`;
      } else if (k < 0.32) {
        out += `<rect x="${x + bw / 2 - 1.5}" y="${y - 46}" width="3" height="46" fill="${L.fill}"/>`;
      } else if (k < 0.45) {
        out += `<rect x="${x + bw * 0.18}" y="${y - 24}" width="${bw * 0.64}" height="24" fill="${L.fill}"/>`;
      }
      if (L.win) {
        const cols = Math.max(2, Math.floor(bw / 12)), rows = Math.floor(bh / 16);
        for (let c = 0; c < cols; c++) for (let rr = 1; rr < rows; rr++) {
          if (r() < 0.24) out += `<rect x="${(x + 5 + c * ((bw - 10) / cols)).toFixed(1)}" y="${(y + rr * 16).toFixed(1)}" width="4" height="6" fill="${L.win}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
        }
      }
      x += bw + (li === layers.length - 1 ? 2 : 6 + r() * 14);
    }
  });
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${out}</svg>`;
}
