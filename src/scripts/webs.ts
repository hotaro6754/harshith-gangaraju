// Procedural spider webs, drawn as SVG path data. Deterministic per seed.
const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

export interface Web { spokes: string[]; rings: string[] }

/** A radial orb web. Ring segments sag toward the centre like real silk. */
export function radialWeb(cx: number, cy: number, r: number, { spokes = 12, rings = 7, seed = 6754, torn = 0 } = {}): Web {
  const rand = rng(seed);
  const angles = Array.from({ length: spokes }, (_, i) => (i / spokes) * Math.PI * 2 + (rand() - 0.5) * 0.18);
  const lens = angles.map(() => r * (0.82 + rand() * 0.22));
  const spokeD = angles.map((a, i) => `M${cx.toFixed(1)} ${cy.toFixed(1)} L${(cx + Math.cos(a) * lens[i]).toFixed(1)} ${(cy + Math.sin(a) * lens[i]).toFixed(1)}`);
  const ringD: string[] = [];
  for (let k = 1; k <= rings; k++) {
    const f = (k / rings) ** 1.15;
    let d = '';
    for (let i = 0; i < spokes; i++) {
      const a = angles[i % spokes], b = angles[(i + 1) % spokes];
      const ra = lens[i % spokes] * f, rb = lens[(i + 1) % spokes] * f;
      const x1 = cx + Math.cos(a) * ra, y1 = cy + Math.sin(a) * ra;
      const x2 = cx + Math.cos(b) * rb, y2 = cy + Math.sin(b) * rb;
      const mid = (a + (b < a ? b + Math.PI * 2 : b)) / 2, sag = (ra + rb) / 2 * 0.86;
      const qx = cx + Math.cos(mid) * sag, qy = cy + Math.sin(mid) * sag;
      if (torn && rand() < torn) continue;
      d += `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} `;
    }
    ringD.push(d);
  }
  return { spokes: spokeD, rings: ringD };
}

/** A single strand between two points, with a little sag. */
export function strand(x1: number, y1: number, x2: number, y2: number, sag = 0.08) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + Math.hypot(x2 - x1, y2 - y1) * sag;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Build an <svg> element containing a web (strokes only). */
export function webSVG(w: number, h: number, web: Web, cls = 'web') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  for (const d of [...web.spokes, ...web.rings]) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}
