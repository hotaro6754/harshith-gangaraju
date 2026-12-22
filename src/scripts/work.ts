// /work: the opening sentence clears the way for the first site, the roles answer,
// and the screens and films open full screen. The taken-apart sites themselves live in world.ts.
import { gsap, ScrollTrigger, onPage, reduced } from './core';
import { play } from './sound';

onPage(({ cleanup }) => {
  const root = document.querySelector<HTMLElement>('[data-wk]');
  if (!root) return;
  const offs: (() => void)[] = [];
  const on = (el: EventTarget, ev: string, fn: (e: any) => void) => { el.addEventListener(ev, fn); offs.push(() => el.removeEventListener(ev, fn)); };
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;

  /* ---------- opening ---------- */
  const op = $('[data-op]'), pin = op.firstElementChild as HTMLElement;
  if (!reduced()) {
    const away = (s: ScrollTrigger) => pin.style.setProperty('--h', s.progress.toFixed(4));
    ScrollTrigger.create({ trigger: op, start: 'top top', end: () => `+=${innerHeight * 0.5}`, onUpdate: away, onRefresh: away });
  }

  /* ---------- roles ---------- */
  const rb = $('[data-rb]'), say = rb.querySelector<HTMLElement>('[data-rb-say]')!;
  const roles = [...rb.querySelectorAll<HTMLButtonElement>('.rb__r')];
  roles.forEach((r) => on(r, 'click', () => { roles.forEach((o) => o.setAttribute('aria-pressed', String(o === r))); say.textContent = r.dataset.line!; play('tick'); }));

  /* ---------- screens and films ---------- */
  let from: HTMLElement | null = null;
  const show = (d: HTMLDialogElement, b: HTMLElement) => { from = b; window.__lenis?.stop(); d.showModal(); if (!reduced()) gsap.from(d, { yPercent: 6, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'all' }); };
  const gd = $<HTMLDialogElement>('[data-gal-d]'), row = $('[data-gal-row]'), fd = $<HTMLDialogElement>('[data-film-d]'), fv = $<HTMLVideoElement>('[data-film-v]');
  root.querySelectorAll<HTMLElement>('[data-gal]').forEach((b) => on(b, 'click', () => {
    $('[data-gal-n]').textContent = b.dataset.name!;
    row.replaceChildren(...(JSON.parse(b.dataset.gal!) as { src: string; alt: string }[]).map((s) => {
      const f = document.createElement('figure'), i = document.createElement('img'), c = document.createElement('figcaption');
      i.src = s.src; i.alt = s.alt; c.textContent = s.alt; f.append(i, c); return f;
    }));
    show(gd, b); row.scrollLeft = 0; row.focus({ preventScroll: true });
  }));
  // a mouse wheel moves the sheet sideways
  on(row, 'wheel', (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); row.scrollLeft += e.deltaY; } });
  row.setAttribute('data-lenis-prevent', '');
  root.querySelectorAll<HTMLElement>('[data-film]').forEach((b) => on(b, 'click', () => {
    $('[data-film-n]').textContent = b.getAttribute('aria-label')!.replace('Play ', '');
    fv.poster = b.dataset.poster!; fv.src = b.dataset.film!; show(fd, b); fv.play().catch(() => {});
  }));
  on($('[data-gal-x]'), 'click', () => gd.close()); on($('[data-film-x]'), 'click', () => fd.close());
  for (const d of [gd, fd]) on(d, 'close', () => { fv.pause(); fv.removeAttribute('src'); fv.load(); window.__lenis?.start(); from?.focus({ preventScroll: true }); });

  /* the first film plays, silent, while it is on screen */
  const v = root.querySelector<HTMLVideoElement>('video[data-loop]');
  if (v && !reduced()) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return v.pause();
      if (!v.src) { v.src = v.dataset.loop!; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); }
      v.play().catch(() => {});
    }, { rootMargin: '20% 0px' });
    io.observe(v); offs.push(() => io.disconnect());
  }
  cleanup(() => offs.forEach((f) => f()));
});
