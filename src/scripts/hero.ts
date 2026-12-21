// Home hero. GSAP owns the timeline (arrival, idle float, scroll); Motion owns touch (springs back
// after a fling, pill pops); Lenis smooths the scroll. Icons live at different depths: near ones
// are sharp and move more with the cursor, far ones are soft and drift slowly.
import { animate } from 'motion';
import { gsap, ScrollTrigger, onPage, reduced, touch } from './core';

type Float = { el: HTMLElement; d: number; px: number; py: number; dx: number; dy: number; fy: number; fr: number; drag: boolean };

onPage(({ cleanup }) => {
  const hx = document.querySelector<HTMLElement>('[data-hx]');
  if (!hx) return;
  const rm = reduced();
  const coarse = touch();

  /* ---------- pills: who I am, then what I made ---------- */
  const timers: number[] = [];
  hx.querySelectorAll<HTMLElement>('[data-pill]').forEach((pill, k) => {
    const imgs = [...pill.querySelectorAll<HTMLImageElement>('img')];
    const tip = pill.querySelector<HTMLElement>('[data-tip]');
    let i = 0, paused = false;
    pill.addEventListener('pointerenter', () => (paused = true));
    pill.addEventListener('pointerleave', () => (paused = false));
    const step = () => {
      if (paused || document.hidden) return;
      imgs[i].classList.remove('on');
      i = (i + 1) % imgs.length;
      imgs[i].classList.add('on');
      if (tip) tip.textContent = imgs[i].dataset.label ?? '';
      if (pill instanceof HTMLAnchorElement && imgs[i].dataset.href) pill.href = imgs[i].dataset.href!;
      if (!rm) animate(pill, { scale: [0.92, 1] }, { type: 'spring', stiffness: 420, damping: 18 });
    };
    if (!rm) timers.push(window.setInterval(step, k === 0 ? 1700 : 2300));
  });
  cleanup(() => timers.forEach(clearInterval));

  /* ---------- roles: a segmented control that walks through the three ---------- */
  const seg = hx.querySelector<HTMLElement>('[data-seg]');
  if (seg) {
    const its = [...seg.querySelectorAll<HTMLElement>('[data-seg-it]')];
    const thumb = seg.querySelector<HTMLElement>('[data-seg-thumb]')!;
    let cur = -1, hold = false;
    const go = (i: number, instant = false) => {
      if (i === cur) return;
      cur = i;
      its.forEach((it, k) => it.classList.toggle('on', k === i));
      const it = its[i];
      gsap.to(thumb, { x: it.offsetLeft, width: it.offsetWidth, duration: instant || rm ? 0 : 0.9, ease: 'power3.inOut' });
    };
    its.forEach((it, k) => {
      it.addEventListener('pointerenter', () => { hold = true; go(k); });
      it.addEventListener('pointerleave', () => (hold = false));
    });
    go(0, true);
    const ro = new ResizeObserver(() => { const c = cur; cur = -1; go(c, true); });
    ro.observe(seg);
    if (!rm) {
      const id = window.setInterval(() => { if (!hold && !document.hidden) go((cur + 1) % its.length); }, 3200);
      cleanup(() => clearInterval(id));
    }
    cleanup(() => ro.disconnect());
  }

  /* ---------- floating icons ---------- */
  const floats: Float[] = [...hx.querySelectorAll<HTMLElement>('[data-float]')].map((el) => ({ el, d: Number(el.dataset.depth), px: 0, py: 0, dx: 0, dy: 0, fy: 0, fr: 0, drag: false }));
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMove = (e: PointerEvent) => { ptr.x = e.clientX / innerWidth - 0.5; ptr.y = e.clientY / innerHeight - 0.5; };
  if (!coarse && !rm) addEventListener('pointermove', onMove);

  // fling: drag an icon anywhere, let go, it springs home
  floats.forEach((f) => {
    let sx = 0, sy = 0, ox = 0, oy = 0;
    const down = (e: PointerEvent) => {
      if (rm) return;
      f.drag = true; f.el.classList.add('is-drag'); document.documentElement.classList.add('is-grabbing');
      f.el.setPointerCapture(e.pointerId);
      sx = e.clientX; sy = e.clientY; ox = f.dx; oy = f.dy;
      gsap.to(f.el, { scale: 1.12, duration: 0.3, ease: 'back.out(3)', overwrite: 'auto' });
    };
    const move = (e: PointerEvent) => { if (!f.drag) return; f.dx = ox + e.clientX - sx; f.dy = oy + e.clientY - sy; };
    const up = () => {
      if (!f.drag) return;
      f.drag = false; f.el.classList.remove('is-drag'); document.documentElement.classList.remove('is-grabbing');
      gsap.to(f.el, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
      animate(f, { dx: 0, dy: 0 }, { type: 'spring', stiffness: 120, damping: 9, mass: 0.8 });
    };
    f.el.addEventListener('pointerdown', down);
    f.el.addEventListener('pointermove', move);
    f.el.addEventListener('pointerup', up);
    f.el.addEventListener('pointercancel', up);
    if (!rm) {
      gsap.to(f, { fy: 10 + f.d * 14, duration: 2.6 + (1 - f.d) * 2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: Math.random() * 2 });
      gsap.to(f, { fr: (Math.random() - 0.5) * 10, duration: 4 + Math.random() * 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
  });

  /* ---------- frame ---------- */
  const blobs = [...hx.querySelectorAll<HTMLElement>('[data-blob]')];
  const sky = hx.querySelector<HTMLElement>('[data-sky]');
  const tick = () => {
    ptr.sx += (ptr.x - ptr.sx) * 0.06;
    ptr.sy += (ptr.y - ptr.sy) * 0.06;
    for (const f of floats) {
      f.px = -ptr.sx * 60 * f.d;
      f.py = -ptr.sy * 40 * f.d;
      f.el.style.translate = `${(f.px + f.dx).toFixed(1)}px ${(f.py + f.dy + f.fy).toFixed(1)}px`;
      f.el.style.rotate = `${f.fr.toFixed(2)}deg`;
    }
    blobs.forEach((b, i) => (b.style.translate = `${ptr.sx * (30 + i * 20)}px ${ptr.sy * (20 + i * 12)}px`));
    if (sky) sky.style.translate = `${ptr.sx * -12}px ${ptr.sy * -8}px`;
  };
  gsap.ticker.add(tick);
  cleanup(() => { gsap.ticker.remove(tick); removeEventListener('pointermove', onMove); });
  if (rm) return;

  /* ---------- arrival ---------- */
  const lines = hx.querySelectorAll('.hx__h .ln');
  const pills = hx.querySelectorAll<HTMLElement>('.pill');
  gsap.set(pills, { scale: 0 });
  gsap.set(floats.map((f) => f.el), { scale: 0, opacity: 0 });
  const arrive = () => gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.1 })
    .from(hx.querySelector('[data-sky]'), { scale: 1.08, opacity: 0, duration: 2.2, ease: 'power2.out' }, 0)
    .from(lines, { yPercent: 50, opacity: 0, filter: 'blur(14px)', duration: 1.5, stagger: 0.12 }, 0.2)
    .from(hx.querySelectorAll('[data-in]'), { y: 16, opacity: 0, filter: 'blur(8px)', duration: 1.2, stagger: 0.1 }, 0.5)
    .add(() => {
      pills.forEach((p, i) => animate(p, { scale: [0, 1] }, { type: 'spring', stiffness: 260, damping: 15, delay: i * 0.12 }));
      // GSAP, not Motion: the scroll-out tween below also writes this transform, and it must see scale 1
      floats.forEach((f, i) => gsap.to(f.el, { scale: 1, opacity: 1, duration: 1.1, ease: 'elastic.out(1, 0.5)', delay: 0.1 + i * 0.07 }));
    }, 0.9)
    .add(() => takeApart(true), 1.5)
    .fromTo('[data-better]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.1, ease: 'power2.inOut' }, 2.4);
  if (document.documentElement.classList.contains('booting')) document.addEventListener('hg:booted', () => arrive(), { once: true });
  else arrive();

  /* ---------- "apart" comes apart, then back together ---------- */
  function takeApart(settle: boolean) {
    const fs = parseFloat(getComputedStyle(apartEl!).fontSize);
    const mid = (chars.length - 1) / 2;
    gsap.to(chars, { x: (i) => (i - mid) * fs * 0.07, y: (i) => (i % 2 ? -1 : 1) * fs * 0.03, rotation: (i) => (i - mid) * 3, duration: 0.9, ease: 'power3.out', overwrite: true });
    if (settle) gsap.to(chars, { x: 0, y: 0, rotation: 0, duration: 1.1, ease: 'power3.inOut', delay: 1.1 });
  }
  const apartEl = hx.querySelector<HTMLElement>('[data-apart]');
  const chars: HTMLElement[] = [];
  if (apartEl) {
    const word = apartEl.textContent ?? '';
    apartEl.setAttribute('aria-label', word);
    apartEl.innerHTML = [...word].map((c) => `<span class="ch" aria-hidden="true">${c}</span>`).join('');
    chars.push(...apartEl.querySelectorAll<HTMLElement>('.ch'));
    const line = apartEl.closest<HTMLElement>('.ln')!;
    if (!coarse) {
      line.addEventListener('pointerenter', () => takeApart(false));
      line.addEventListener('pointerleave', () => gsap.to(chars, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: 'power3.inOut', overwrite: true }));
    }
  }

  /* ---------- what I'm into: one word at a time ---------- */
  const rot = hx.querySelector<HTMLElement>('[data-rot]');
  if (rot) {
    const ws = [...rot.querySelectorAll<HTMLElement>('.rot__w')];
    let k = 0;
    gsap.set(ws.slice(1), { yPercent: 110, opacity: 1 });
    gsap.set(rot, { width: ws[0].offsetWidth });
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const a = ws[k], b = ws[(k = (k + 1) % ws.length)];
      gsap.to(a, { yPercent: -110, duration: 0.7, ease: 'power3.inOut' });
      gsap.fromTo(b, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'power3.inOut' });
      gsap.to(rot, { width: b.offsetWidth, duration: 0.7, ease: 'power3.inOut' });
    }, 2400);
    cleanup(() => clearInterval(id));
  }

  /* ---------- leaving: the sentence lifts, icons scatter by depth ---------- */
  const out = gsap.timeline({ scrollTrigger: { trigger: hx, start: 'top top', end: 'bottom top', scrub: 0.6 } });
  lines.forEach((l, i) => out.to(l, { yPercent: -40 - i * 25, ease: 'none' }, 0));
  floats.forEach((f) => out.to(f.el, { y: -innerHeight * (0.2 + f.d * 0.6), x: (parseFloat(getComputedStyle(f.el).left) - innerWidth / 2) * 0.25, ease: 'none' }, 0));
  out.to(hx.querySelector('[data-sky]'), { yPercent: 8, ease: 'none' }, 0);
  cleanup(() => ScrollTrigger.getAll().forEach((s) => s.trigger === hx && s.kill()));
});
