// Work files: each folder sticks; as the next slides over it, the one underneath sinks back and dims
// a touch, so the stack reads as depth. The Qyverix file cycles its products while it's on screen.
import { gsap, ScrollTrigger, onPage, reduced } from './core';

onPage(({ cleanup }) => {
  const root = document.querySelector<HTMLElement>('[data-gl]');
  if (!root) return;
  const rm = reduced();
  const items = [...root.querySelectorAll<HTMLElement>('[data-fd-item]')];

  if (!rm) {
    items.forEach((li, i) => {
      const next = items[i + 1];
      if (!next) return;
      const inner = li.querySelector<HTMLElement>('[data-fd-in]')!;
      const tw = gsap.to(inner, {
        scale: 0.94, yPercent: -1.5, filter: 'brightness(0.93)', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top+=24', scrub: true },
      });
      cleanup(() => { tw.scrollTrigger?.kill(); tw.kill(); });
    });

    // each file's sheet contents rise in as it arrives
    items.forEach((li) => {
      const bits = li.querySelectorAll('.fd__k, .fd__t, .fd__line, .fd__role, .fd__btns, .fd__win');
      const tw = gsap.from(bits, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: li, start: 'top 75%', once: true } });
      cleanup(() => { tw.scrollTrigger?.kill(); tw.kill(); });
    });
  }

  // Qyverix: step through its products while its file is on screen
  const q = root.querySelector<HTMLElement>('#f-qyverix');
  const qi = q ? [...q.querySelectorAll<HTMLElement>('[data-q-cycle]')] : [];
  let on = false, k = 0;
  if (q) {
    const st = ScrollTrigger.create({ trigger: q, start: 'top bottom', end: 'bottom top', onToggle: (s) => { on = s.isActive; } });
    cleanup(() => st.kill());
  }
  const cycle = window.setInterval(() => {
    if (rm || !on || qi.length < 2) return;
    qi[k].classList.remove('on'); k = (k + 1) % qi.length; qi[k].classList.add('on');
  }, 2600);
  cleanup(() => clearInterval(cycle));
});
