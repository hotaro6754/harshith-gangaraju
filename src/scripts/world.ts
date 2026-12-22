// Scroll for the taken-apart sites: each one opens as a window in the screen before it, fills the screen as
// the live page, then comes apart. Only three custom properties per screen are written, and only while it moves.
import { gsap, ScrollTrigger, onPage, reduced, touch } from './core';
import { play } from './sound';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

onPage(({ cleanup }) => {
  const all = [...document.querySelectorAll<HTMLElement>('[data-wd]')];
  if (!all.length) return;
  const offs: (() => void)[] = [];
  const on = (el: EventTarget, ev: string, fn: (e: any) => void) => { el.addEventListener(ev, fn, { passive: true }); offs.push(() => el.removeEventListener(ev, fn)); };

  /* the page in its other theme: pictures load the first time they are asked for */
  all.forEach((wd) => {
    const own = wd.querySelector<HTMLButtonElement>('[data-wd-own]'), alt = wd.querySelector<HTMLButtonElement>('[data-wd-alt]');
    if (!own || !alt) return;
    const set = async (v: boolean) => {
      own.setAttribute('aria-pressed', String(!v)); alt.setAttribute('aria-pressed', String(v));
      if (v) await Promise.all([...wd.querySelectorAll<HTMLImageElement>('img[data-src]')].map((i) => { i.src = i.dataset.src!; i.removeAttribute('data-src'); return i.decode().catch(() => {}); }));
      wd.dataset.alt = v ? '1' : '0';
      play('tick');
    };
    on(own, 'click', () => set(false)); on(alt, 'click', () => set(true));
  });

  if (reduced()) { cleanup(() => offs.forEach((f) => f())); return; }
  const html = document.documentElement;
  html.classList.add('wd-live');

  const small = innerWidth <= 860;
  let live: HTMLElement | null = null;
  all.forEach((wd, i) => {
    const world = wd.querySelector<HTMLElement>('[data-world]')!;
    const peek = wd.hasAttribute('data-wd-peek'); // the next case: opens, never comes apart
    const lead = wd.hasAttribute('data-wd-lead'); // the first screen of a case: already full, no window
    wd.style.zIndex = String(i + 1);
    let open = false;
    // off screen the pictures are not painted, but the story stays reachable with the keyboard
    const pics = [...world.querySelectorAll<HTMLElement>('.wd__plane, .wd__back')], rest = (v: boolean) => pics.forEach((e) => (e.style.visibility = v ? 'hidden' : 'visible'));
    const paint = (st: ScrollTrigger) => {
      const vh = innerHeight, y = st.scroll() - st.start; // 0 when its top meets the bottom of the screen
      const e = lead ? 1 : clamp((y - vh * 0.12) / (vh * 0.88));
      const t = peek ? 0 : clamp((y - vh * 1.05) / (vh * 0.43));
      const p = ease(t);
      world.style.setProperty('--e', e.toFixed(4));
      world.style.setProperty('--p', p.toFixed(4));
      world.style.setProperty('--c', clamp((t - 0.5) / 0.5).toFixed(4));
      const now = t > 0.7;
      if (now !== open) { open = now; wd.classList.toggle('is-open', now); play(now ? 'part' : 'join'); }
      if (y > vh * 0.5 && y < vh * 2.6) live = world;
    };
    const st = ScrollTrigger.create({ trigger: wd, start: 'top bottom', end: 'bottom top', onUpdate: paint, onRefresh: paint, onToggle: (s) => rest(!s.isActive) });
    paint(st);
    rest(!st.isActive);
    // tabbing into a story that has not opened yet scrolls to where it is open
    on(wd, 'focusin', () => { if (!open && !peek && !(wd as any)._go) { (wd as any)._go = 1; window.__lenis?.scrollTo(st.start + innerHeight * 1.56, { duration: 0.6, onComplete: () => { (wd as any)._go = 0; } }); } });
  });

  // anything that changes the page's height moves every start and end below it: measure again
  let tall = document.body.offsetHeight, wait = 0;
  const ro = new ResizeObserver(() => { const h = document.body.offsetHeight; if (Math.abs(h - tall) < 2) return; tall = h; clearTimeout(wait); wait = window.setTimeout(() => ScrollTrigger.refresh(), 120); });
  ro.observe(document.body); offs.push(() => { ro.disconnect(); clearTimeout(wait); });

  /* the loose parts lean away from the pointer, near ones more than far ones */
  if (!small && !touch()) {
    all.forEach((wd) => wd.querySelectorAll<HTMLElement>('.wd__l').forEach((l) => l.style.setProperty('--z', String(0.35 + Number(l.style.zIndex) * 0.28))));
    const at = { x: 0, y: 0 }; let last = '';
    on(window, 'pointermove', (e: PointerEvent) => { gsap.to(at, { x: (e.clientX / innerWidth - 0.5) * -1.6, y: (e.clientY / innerHeight - 0.5) * -1.8, duration: 1.1, ease: 'power3.out', overwrite: true }); });
    const tick = () => { if (!live) return; const k = at.x.toFixed(3) + at.y.toFixed(3); if (k === last) return; last = k; live.style.setProperty('--px', at.x.toFixed(3)); live.style.setProperty('--py', at.y.toFixed(3)); };
    gsap.ticker.add(tick); offs.push(() => gsap.ticker.remove(tick));
  }
  cleanup(() => { offs.forEach((f) => f()); html.classList.remove('wd-live'); });
});
