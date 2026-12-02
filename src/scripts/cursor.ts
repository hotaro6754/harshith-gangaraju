// Web-shooter cursor. A small spider follows the pointer (Motion springs own its transform);
// hovering anything interactive fires a web line that sticks to it; clicking shoots a web splat.
// Webs are painted on one canvas. Touch: no cursor, a tap leaves a web splat instead.
import { animate } from 'motion';
import { play } from './sound';
import { reduced, touch } from './core';

type Splat = { x: number; y: number; t0: number; seed: number };
let started = false;

export function startCursor() {
  if (started) return;
  started = true;
  const cv = document.getElementById('webcanvas') as HTMLCanvasElement;
  const spider = document.getElementById('spider') as HTMLElement;
  const ctx = cv.getContext('2d')!;
  const dpr = Math.min(devicePixelRatio, 2);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);

  const isTouch = touch();
  const p = { x: innerWidth / 2, y: innerHeight / 2 };
  let anchor: { x: number; y: number; t0: number; el: Element } | null = null;
  const splats: Splat[] = [];
  const spring = { type: 'spring' as const, stiffness: 900, damping: 50, mass: 0.6 };

  if (!isTouch) {
    document.documentElement.classList.add('has-cursor');
    addEventListener('pointermove', (e) => {
      p.x = e.clientX; p.y = e.clientY;
      animate(spider, { x: e.clientX, y: e.clientY }, spring);
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const el = (e.target as Element).closest('a, button, [data-web], input, textarea, select, label');
      if (!el || el === anchor?.el) return;
      const r = el.getBoundingClientRect();
      const ax = Math.min(Math.max(p.x, r.left + 6), r.right - 6);
      const ay = r.top + Math.min(r.height * 0.5, 18);
      anchor = { x: ax, y: ay, t0: performance.now(), el };
      spider.dataset.state = 'attached';
      animate(spider.firstElementChild as Element, { scale: [1, 1.35, 1.12], rotate: [0, -12, 0] }, { duration: 0.35 });
      play('tick');
    });
    document.addEventListener('pointerout', (e) => {
      const el = (e.target as Element).closest('a, button, [data-web], input, textarea, select, label');
      if (el && el === anchor?.el && !el.contains(e.relatedTarget as Node)) { anchor = null; spider.dataset.state = 'idle'; }
    });
    addEventListener('pointerdown', (e) => {
      splats.push({ x: e.clientX, y: e.clientY, t0: performance.now(), seed: Math.random() * 1e6 });
      play('thwip');
      animate(spider.firstElementChild as Element, { scale: [1, 0.8, 1] }, { duration: 0.25 });
    });
    document.addEventListener('astro:before-swap', () => { anchor = null; spider.dataset.state = 'idle'; });
  } else {
    addEventListener('pointerdown', (e) => { splats.push({ x: e.clientX, y: e.clientY, t0: performance.now(), seed: Math.random() * 1e6 }); play('thwip'); }, { passive: true });
  }

  function webAt(x: number, y: number, r: number, a: number, seed: number) {
    let s = seed >>> 0;
    const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const n = 9, ang = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + rand() * 0.4);
    ctx.globalAlpha = a;
    ctx.beginPath();
    ang.forEach((g) => { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(g) * r * (0.7 + rand() * 0.4), y + Math.sin(g) * r * (0.7 + rand() * 0.4)); });
    for (let k = 1; k <= 3; k++) {
      const f = (k / 3) * r * 0.85;
      ang.forEach((g, i) => {
        const h = ang[(i + 1) % n];
        const x1 = x + Math.cos(g) * f, y1 = y + Math.sin(g) * f, x2 = x + Math.cos(h) * f, y2 = y + Math.sin(h) * f;
        const m = (g + (h < g ? h + Math.PI * 2 : h)) / 2;
        ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x + Math.cos(m) * f * 0.82, y + Math.sin(m) * f * 0.82, x2, y2);
      });
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const loop = (now: number) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = 'round';
    // attached web line: shoots out (120 ms), then holds with a slight sag that follows the pointer
    if (anchor && !reduced()) {
      const k = Math.min(1, (now - anchor.t0) / 120);
      const ex = p.x + (anchor.x - p.x) * k, ey = p.y + (anchor.y - p.y) * k;
      const sag = Math.min(40, Math.hypot(anchor.x - p.x, anchor.y - p.y) * 0.12);
      ctx.strokeStyle = 'rgba(243,236,221,.92)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo((p.x + ex) / 2, (p.y + ey) / 2 + sag, ex, ey); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,174,239,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x - 2, p.y + 1); ctx.quadraticCurveTo((p.x + ex) / 2 - 2, (p.y + ey) / 2 + sag + 1, ex - 2, ey + 1); ctx.stroke();
      if (k === 1) { ctx.strokeStyle = 'rgba(243,236,221,.9)'; ctx.lineWidth = 1.2; webAt(anchor.x, anchor.y, 10, 0.9, 7); }
    }
    // click / tap splats: expand fast, hang, fade
    for (let i = splats.length - 1; i >= 0; i--) {
      const s = splats[i], age = (now - s.t0) / 1000;
      if (age > 1.4) { splats.splice(i, 1); continue; }
      const grow = Math.min(1, age / 0.14), fade = age < 0.8 ? 1 : 1 - (age - 0.8) / 0.6;
      ctx.strokeStyle = 'rgba(243,236,221,1)'; ctx.lineWidth = 1.4;
      webAt(s.x, s.y, 46 * grow, fade, s.seed);
      ctx.strokeStyle = 'rgba(229,32,46,1)'; ctx.lineWidth = 1;
      webAt(s.x + 2, s.y + 1, 46 * grow, fade * 0.45, s.seed);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
