// The collage on home. Scroll gathers the pieces and lets them go; the pointer leans them; a tap walks to the
// folder and, for a Qyverix product, switches the folder to that product.
import { gsap, ScrollTrigger, onPage, reduced, touch } from './core';
import { play } from './sound';

onPage(({ cleanup }) => {
  const co = document.querySelector<HTMLElement>('[data-co]'), pin = co?.querySelector<HTMLElement>('[data-co-pin]');
  if (!co || !pin) return;

  const tap = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-co-b]'), to = b && document.querySelector<HTMLElement>(b.hash);
    if (!b || !to) return;
    if (b.dataset.pick) document.querySelector<HTMLButtonElement>(`[data-qp-btn="${b.dataset.pick}"]`)?.click();
    if (!window.__lenis) return; // the plain link still works
    e.preventDefault();
    window.__lenis.scrollTo(to, { duration: 1.6, offset: -8 });
  };
  co.addEventListener('click', tap);
  cleanup(() => co.removeEventListener('click', tap));
  if (reduced()) return;

  let together = false;
  const gather = (s: ScrollTrigger) => {
    const a = Math.pow(1 - s.progress, 1.15);
    pin.style.setProperty('--a', a.toFixed(4));
    if ((a < 0.04) !== together) { together = a < 0.04; if (together) play('join'); }
  };
  const leave = (s: ScrollTrigger) => pin.style.setProperty('--h', Math.pow(s.progress, 1.35).toFixed(4));
  ScrollTrigger.create({ trigger: co, start: 'top 88%', end: 'top 4%', onUpdate: gather, onRefresh: gather });
  ScrollTrigger.create({ trigger: co, start: () => `top+=${innerHeight * 0.25} top`, end: () => `top+=${innerHeight * 1.1} top`, onUpdate: leave, onRefresh: leave });

  // the lean goes through two properties, never through GSAP transforms on the pieces: GSAP would fold the
  // pieces' own translate, rotate and scale into one fixed transform and scroll could not move them any more
  if (!touch()) {
    const at = { x: 0, y: 0 };
    const paint = () => { pin.style.setProperty('--lx', at.x.toFixed(2)); pin.style.setProperty('--ly', at.y.toFixed(2)); };
    const lean = (e: PointerEvent) => gsap.to(at, { x: (0.5 - e.clientX / innerWidth) * 12, y: (0.5 - e.clientY / innerHeight) * 10, duration: 1, ease: 'power3.out', overwrite: true, onUpdate: paint });
    co.addEventListener('pointermove', lean);
    cleanup(() => { co.removeEventListener('pointermove', lean); gsap.killTweensOf(at); });
  }
});
