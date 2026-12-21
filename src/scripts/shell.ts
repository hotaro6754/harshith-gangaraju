// Boots once per visit: Lenis, web cursor, page transitions, entered-state carry-over.
import { gsap, ScrollTrigger, lenis, reduced } from './core';
// (the old web-shooter cursor is retired: the site uses Mac-style CSS cursors, see global.css)
import { play } from './sound';

lenis();

// the preloader runs once per session; keep that state across client-side swaps
document.addEventListener('astro:after-swap', () => {
  if (sessionStorage.getItem('e6754-entered')) document.documentElement.classList.add('is-entered');
});

// in-page anchors go through Lenis
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest('a[href^="#"]') as HTMLAnchorElement | null;
  if (!a || !window.__lenis) return;
  const t = document.querySelector(a.getAttribute('href')!);
  if (t) { e.preventDefault(); window.__lenis.scrollTo(t as HTMLElement, { offset: -20 }); }
});

// ───── page transition: a web line slashes across, comic bands slam over, the page tears through ─────
const bands = () => gsap.utils.toArray<HTMLElement>('.swap__band');
function coverIn() {
  if (reduced()) return Promise.resolve();
  return new Promise<void>((res) => {
    gsap.timeline({ onComplete: res })
      .set('#swap', { visibility: 'visible' })
      .fromTo('#swap-strand', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.22, ease: 'thwip', onStart: () => play('thwip') })
      .fromTo(bands(), { xPercent: 110 }, { xPercent: 0, duration: 0.5, ease: 'expo.inOut', stagger: 0.06, onStart: () => play('swing') }, 0.08)
      .fromTo('.swap__sfx', { opacity: 0, scale: 0.4, rotate: -14 }, { opacity: 1, scale: 1, rotate: -6, duration: 0.25, ease: 'back.out(3)' }, 0.42);
  });
}
function coverOut() {
  if (reduced()) return;
  gsap.timeline()
    .to('.swap__sfx', { opacity: 0, scale: 1.3, duration: 0.18 })
    .to('#swap-strand', { opacity: 0, duration: 0.1 }, 0)
    .to(bands().reverse(), { xPercent: -130, duration: 0.6, ease: 'expo.inOut', stagger: 0.05 }, 0.05)
    .set('#swap', { visibility: 'hidden' })
    .set('#swap-strand', { opacity: 1 });
}
document.addEventListener('astro:before-preparation', (e: any) => {
  const original = e.loader;
  e.loader = async () => { await coverIn(); await original(); };
});
document.addEventListener('astro:after-swap', () => {
  window.__lenis?.scrollTo(0, { immediate: true });
  window.__lenis?.start();
  coverOut();
  ScrollTrigger.refresh();
});
