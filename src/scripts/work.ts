// Clients & work: Qyverix product switcher with a Paper/Ink theme and Kip, a lightbox for real
// screens, a film player, and the scroll choreography (stages open from a slit, RBAC lights up).
import { gsap, ScrollTrigger, SplitText, onPage, reduced } from './core';
import { animate } from 'motion';

onPage(({ cleanup }) => {
  const root = document.querySelector<HTMLElement>('[data-wk]');
  if (!root) return;
  const offs: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    el.addEventListener(ev, fn as EventListener);
    offs.push(() => el.removeEventListener(ev, fn as EventListener));
  };

  /* ---------- Qyverix: product tabs, theme, Kip ---------- */
  const q = root.querySelector<HTMLElement>('[data-q]');
  if (q) {
    const tabs = [...q.querySelectorAll<HTMLButtonElement>('[data-q-tab]')];
    const panels = [...q.querySelectorAll<HTMLElement>('[data-q-panel]')];
    const themeWrap = q.querySelector<HTMLElement>('[data-q-themewrap]')!;
    const themeBtns = [...q.querySelectorAll<HTMLButtonElement>('[data-q-theme]')];
    let theme: 'light' | 'dark' = 'light';

    const paintTheme = (panel: HTMLElement) => {
      const dark = theme === 'dark' && panel.dataset.hasDark === '1';
      const img = panel.querySelector<HTMLImageElement>('.stage__img');
      if (img) {
        const want = dark ? img.dataset.dark! : img.dataset.light!;
        if (!img.src.endsWith(want)) {
          if (reduced()) img.src = want;
          else {
            img.classList.add('is-swap');
            setTimeout(() => { img.onload = () => img.classList.remove('is-swap'); img.src = want; }, 220);
          }
        }
      }
      panel.querySelectorAll<HTMLImageElement>('[data-kip]').forEach((k) => (k.src = `/kip/${k.dataset.kip}-${theme}.webp`));
    };
    const setTheme = (t: 'light' | 'dark') => {
      theme = t;
      q.dataset.theme = t;
      themeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.qTheme === t)));
      panels.forEach((p) => { if (!p.hidden) paintTheme(p); });
    };
    const select = (i: number, focus = false) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => (p.hidden = k !== i));
      const p = panels[i];
      themeWrap.classList.toggle('is-off', p.dataset.hasDark !== '1');
      paintTheme(p);
      if (focus) tabs[i].focus();
      if (!reduced()) {
        const st = p.querySelector<HTMLElement>('[data-stage]');
        if (st) { (st.querySelector<HTMLElement>('.stage__frame') ?? st).style.clipPath = 'none'; animate(st, { opacity: [0, 1], transform: ['translateY(18px) scale(0.985)', 'none'] }, { type: 'spring', bounce: 0.15, duration: 0.7 }); }
        p.querySelectorAll<HTMLElement>('.cs__body > *, .strip').forEach((el, k) => animate(el, { opacity: [0, 1], transform: ['translateY(12px)', 'none'] }, { delay: 0.08 + k * 0.06, duration: 0.5 }));
        const kip = p.querySelector<HTMLElement>('.kip');
        if (kip) animate(kip, { opacity: [0, 1], transform: ['translateY(40px) rotate(12deg)', 'none'] }, { type: 'spring', bounce: 0.5, duration: 0.8, delay: 0.25 });
      }
      ScrollTrigger.refresh();
    };
    tabs.forEach((t, i) => {
      on(t, 'click', () => select(i));
      on(t, 'keydown', (e) => {
        const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (n) { e.preventDefault(); select((i + n + tabs.length) % tabs.length, true); }
      });
    });
    themeBtns.forEach((b) => on(b, 'click', () => setTheme(b.dataset.qTheme as 'light' | 'dark')));
    themeWrap.classList.toggle('is-off', panels[0].dataset.hasDark !== '1');
  }

  /* ---------- lightbox + films ---------- */
  const zd = root.querySelector<HTMLDialogElement>('[data-zoom-dialog]')!;
  const zi = zd.querySelector<HTMLImageElement>('[data-zoom-img]')!;
  const zc = zd.querySelector<HTMLElement>('[data-zoom-cap]')!;
  const fd = root.querySelector<HTMLDialogElement>('[data-film-dialog]')!;
  const fv = fd.querySelector<HTMLVideoElement>('[data-film-video]')!;
  let opener: HTMLElement | null = null;
  const open = (d: HTMLDialogElement, from: HTMLElement) => {
    opener = from;
    window.__lenis?.stop();
    d.showModal();
    if (!reduced()) animate(d, { opacity: [0, 1], transform: ['scale(0.96)', 'none'] }, { type: 'spring', bounce: 0.2, duration: 0.5 });
  };
  root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach((b) => on(b, 'click', () => {
    zi.src = b.dataset.zoom!; zi.alt = b.dataset.alt ?? ''; zc.textContent = b.dataset.alt ?? '';
    open(zd, b);
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-film]').forEach((b) => on(b, 'click', () => {
    fv.poster = b.dataset.poster!; fv.src = b.dataset.film!;
    open(fd, b);
    fv.play().catch(() => {});
  }));
  for (const d of [zd, fd]) {
    on(d, 'click', (e) => {
      const t = e.target as HTMLElement;
      if (t === d || t.matches('[data-zoom-close],[data-film-close]')) d.close();
    });
    on(d, 'close', () => {
      if (d === fd) { fv.pause(); fv.removeAttribute('src'); fv.load(); }
      window.__lenis?.start();
      opener?.focus();
    });
  }

  /* ---------- scroll choreography ---------- */
  if (!reduced()) {
    root.querySelectorAll<HTMLElement>('[data-wk-split]').forEach((el) => {
      const s = SplitText.create(el, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 105, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    // stages open from a slit and settle; the picture drifts against its frame
    root.querySelectorAll<HTMLElement>('[data-stage]').forEach((st) => {
      const clip = st.querySelector<HTMLElement>('.stage__frame') ?? st;
      gsap.fromTo(clip, { clipPath: 'inset(10% 7% 10% 7% round 26px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: st, start: 'top 95%', end: 'top 40%', scrub: 0.6 } });
      const img = st.querySelector('.stage__img');
      if (img) gsap.fromTo(img, { scale: 1.1, yPercent: -2.5 }, { scale: 1, yPercent: 2.5, ease: 'none', scrollTrigger: { trigger: st, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // RBAC: permissions light up row by row, like a policy being evaluated
    const rb = root.querySelector('[data-rbac]');
    if (rb) gsap.from(rb.querySelectorAll('.rbac__cell i'), { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(3)', stagger: 0.018, scrollTrigger: { trigger: rb, start: 'top 70%' } });
    root.querySelectorAll<HTMLElement>('.strip').forEach((s) => gsap.from(s.querySelectorAll('.strip__it'), { x: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: s, start: 'top 92%' } }));
  }

  cleanup(() => offs.forEach((f) => f()));
});
