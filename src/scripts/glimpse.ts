// Work files: each folder sticks; as the next slides over it, the one underneath sinks back. Pictures
// drift slower than their frame. The Qyverix film loads and plays only while its folder is near.
import { gsap, onPage, reduced } from './core';

onPage(({ cleanup }) => {
  const root = document.querySelector<HTMLElement>('[data-gl]');
  if (!root) return;
  const film = root.querySelector<HTMLVideoElement>('[data-fd-film]');
  const rm = reduced();
  // Qyverix: pick a product. The picture changes, and journey.ts takes the controller apart and puts it
  // back with the parts that product needed.
  let near = false, playFilm = () => {};
  const say = (name: string, detail: unknown) => document.dispatchEvent(new CustomEvent(name, { detail }));
  const btns = [...root.querySelectorAll<HTMLButtonElement>('[data-qp-btn]')], its = [...root.querySelectorAll<HTMLElement>('[data-qp]')], arts = [...root.querySelectorAll<HTMLElement>('[data-qa]')];
  btns.forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.qpBtn!;
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    its.forEach((x) => (x.hidden = x.dataset.qp !== id));
    arts.forEach((x) => x.classList.toggle('is-on', x.dataset.qa === id));
    say('hg:parts', its.find((x) => !x.hidden)!.dataset.crafts!.split(' '));
    playFilm();
    if (!rm) gsap.from(its.find((x) => !x.hidden)!.children, { y: 16, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
  }));
  root.querySelectorAll<HTMLElement>('.qp [data-hot]').forEach((h) => { h.addEventListener('pointerenter', () => say('hg:hot', h.dataset.hot)); h.addEventListener('pointerleave', () => say('hg:hot', '')); });

  if (film && !rm) {
    playFilm = () => {
      if (!near || !film.classList.contains('is-on')) return film.pause();
      const s = film.querySelector<HTMLSourceElement>('source')!;
      if (!s.src) { s.src = s.dataset.src!; film.load(); }
      film.play().catch(() => {});
    };
    const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; playFilm(); }, { rootMargin: '40% 0px' });
    io.observe(film); cleanup(() => io.disconnect());
  }
  if (rm) return;

  const items = [...root.querySelectorAll<HTMLElement>('[data-fd-item]')];
  items.forEach((li, i) => {
    const img = li.querySelector('[data-fd-img]');
    if (img && !li.classList.contains('fd--toni')) gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: li, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from(li.querySelectorAll('.fd__t, .fd__line, .fd__role, .fd__copy > .pts, .fd__btns, .qp__names'), { y: 46, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: li, start: 'top 62%', once: true } });
    const next = items[i + 1];
    if (!next) return;
    const st = { trigger: next, start: 'top bottom', end: 'top top+=24', scrub: true };
    gsap.to(li.querySelector('[data-fd-in]'), { scale: 0.93, yPercent: -1.5, ease: 'none', scrollTrigger: st });
    // the covered tab bows out before the next one is over it, so no half-words peek from behind
    gsap.to(li.querySelector('[data-fd-tab]'), { yPercent: 101, ease: 'power2.in', scrollTrigger: { trigger: next, start: 'top 34%', end: 'top 8%', scrub: true } });
  });
});
