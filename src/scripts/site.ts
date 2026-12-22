// Site-wide: smooth scroll, Vizag clock, reveals, case-shot tilt.
import { onPage, lenis, reduced, touch } from './core';
import { animate } from 'motion';

function clock() {
  const el = document.querySelector<HTMLElement>('[data-clock]');
  if (!el) return () => {};
  const fmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
  const tick = () => { el.textContent = `Vizag · ${fmt.format(new Date())} IST`; };
  tick();
  const id = window.setInterval(tick, 15000);
  return () => clearInterval(id);
}

let first = true;
onPage(({ cleanup }) => {
  const l = lenis();
  // a fresh visit starts at the top. After a page change, or on a link to one work, the browser has already
  // put the page where it belongs (the target, or where Back should return to): only tell Lenis about it
  l?.resize(); // it still has the last page's height, and would stop short at it
  l?.scrollTo(first && !location.hash ? 0 : scrollY, { immediate: true, force: true });
  first = false;
  cleanup(clock());

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
  cleanup(() => io.disconnect());

  if (!reduced() && !touch()) {
    document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
      const mv = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        animate(el, { rotateY: x * 5, rotateX: -y * 4, transformPerspective: 1400 }, { type: 'spring', stiffness: 120, damping: 16 });
      };
      const out = () => animate(el, { rotateY: 0, rotateX: 0 }, { type: 'spring', stiffness: 120, damping: 16 });
      el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', out);
      cleanup(() => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', out); });
    });
  }
});
