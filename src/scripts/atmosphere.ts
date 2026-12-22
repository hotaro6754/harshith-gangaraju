// The rise through the sky. One camera value, driven by scroll (GSAP ScrollTrigger + Lenis),
// moves every cloud and object toward the viewer in CSS 3D. Objects open a card (Motion springs);
// each card has its own toy: a click-wheel player with wired earphones (verlet rope), the Se7en box,
// a character select, words that do what they say, a viewfinder.
import { animate } from 'motion';
import { gsap, ScrollTrigger, onPage, reduced, touch } from './core';

type Item = { el: HTMLElement; kind: string; x: number; y: number; z: number; seen: boolean };
type Pt = { x: number; y: number; px: number; py: number; pin?: boolean };

onPage(({ cleanup }) => {
  const atm = document.querySelector<HTMLElement>('[data-atm]');
  if (!atm) return;
  const rm = reduced();
  const coarse = touch();
  const card = atm.querySelector<HTMLDialogElement>('[data-atm-card]')!;
  const articles = [...card.querySelectorAll<HTMLElement>('[data-card]')];
  const offs: (() => void)[] = [];
  const on = (el: EventTarget, ev: string, fn: (e: any) => void, opt?: AddEventListenerOptions) => {
    el.addEventListener(ev, fn, opt);
    offs.push(() => el.removeEventListener(ev, fn, opt));
  };
  cleanup(() => offs.forEach((f) => f()));

  /* ---------- the "found" meter counts only the cards actually opened: 10/10 means every one ---------- */
  const countEl = atm.querySelector<HTMLElement>('[data-atm-count]')!;
  const total = atm.querySelectorAll('[data-open]').length;
  let opened = new Set<string>();
  try { opened = new Set(JSON.parse(sessionStorage.getItem('hg-opened') || '[]')); } catch {}
  const showCount = () => {
    countEl.textContent = String(Math.min(total, opened.size));
    atm.classList.toggle('is-all-found', opened.size >= total);
    try { sessionStorage.setItem('hg-found', String(Math.min(total, opened.size))); } catch {}
  };
  showCount();

  /* ---------- card ---------- */
  let opener: HTMLElement | null = null;
  let openId = '';
  const nextName = card.querySelector<HTMLElement>('[data-room-name]')!;
  // step into a room: the dialog stays, the article inside it changes
  const enter = (id: string) => {
    openId = id;
    opened.add(id);
    try { sessionStorage.setItem('hg-opened', JSON.stringify([...opened])); } catch {}
    showCount();
    articles.forEach((a) => (a.hidden = a.dataset.card !== id));
    const i = articles.findIndex((a) => a.dataset.card === id), art = articles[i];
    nextName.textContent = articles[(i + 1) % articles.length].dataset.name!;
    card.setAttribute('aria-label', art.dataset.name!);
    card.scrollTop = 0;
    rope.stop();
    if (id === 'music') rope.start();
    if (!rm) {
      animate(art.querySelectorAll('.tc__head > *'), { opacity: [0, 1], y: [50, 0] }, { delay: (k: number) => 0.12 + k * 0.07, type: 'spring', stiffness: 190, damping: 22 } as any);
      const main = art.querySelector('.tc__head')!.nextElementSibling as HTMLElement | null;
      if (main) main.animate({ opacity: [0, 1] }, { duration: 500, delay: 180, fill: 'backwards', easing: 'ease-out' });
    }
  };
  // the room opens out of the object you tapped, and closes back into it
  const origin = () => { const r = opener?.getBoundingClientRect(); return r && r.width ? `${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px` : '50% 50%'; };
  const open = (id: string, from: HTMLElement) => {
    opener = from;
    const at = origin();
    card.showModal();
    window.__lenis?.stop();
    enter(id);
    card.querySelector<HTMLElement>(`[data-card="${id}"] h3`)!.focus({ preventScroll: true });
    if (!rm) card.animate({ clipPath: [`circle(0px at ${at})`, `circle(150vmax at ${at})`] }, { duration: 900, easing: 'cubic-bezier(0.7, 0, 0.2, 1)' });
  };
  const close = () => {
    if (!card.open) return;
    const end = () => { card.close(); rope.stop(); openId = ''; window.__lenis?.start(); opener?.focus({ preventScroll: true }); };
    if (rm) return end();
    const at = origin();
    card.animate({ clipPath: [`circle(120vmax at ${at})`, `circle(0px at ${at})`] }, { duration: 520, easing: 'cubic-bezier(0.6, 0, 0.3, 1)', fill: 'forwards' }).finished.then((an) => { end(); an.cancel(); }, end);
  };
  const walk = (d: number) => {
    const i = articles.findIndex((a) => a.dataset.card === openId), id = articles[(i + d + articles.length) % articles.length].dataset.card!;
    enter(id);
    if (!rm) card.animate({ clipPath: d > 0 ? ['inset(0 0 0 100%)', 'inset(0)'] : ['inset(0 100% 0 0)', 'inset(0)'] }, { duration: 620, easing: 'cubic-bezier(0.7, 0, 0.2, 1)' });
  };
  card.querySelectorAll<HTMLElement>('[data-room]').forEach((b) => on(b, 'click', () => walk(+b.dataset.room!)));
  atm.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => {
    on(b, 'click', () => open(b.dataset.open!, b));
    if (!coarse && !rm) on(b, 'pointerenter', () => animate(b.querySelector('.atm__tag')!, { y: [-4, 0] }, { type: 'spring', stiffness: 500, damping: 15 }));
  });
  on(card.querySelector('[data-atm-close]')!, 'click', close);
  on(card, 'cancel', (e: Event) => { e.preventDefault(); close(); });
  cleanup(() => { if (card.open) card.close(); window.__lenis?.start(); });
  // the menu links straight into a room: /#room-games
  const goRoom = (id: string) => {
    const b = atm.querySelector<HTMLElement>(`[data-open="${CSS.escape(id)}"]`);
    if (!b) return;
    window.__lenis ? window.__lenis.scrollTo(atm, { immediate: true, force: true, offset: innerHeight }) : atm.scrollIntoView();
    if (card.open) enter(id); else open(id, b);
  };
  const byHash = () => {
    if (!location.hash.startsWith('#room-')) return;
    const id = location.hash.slice(6);
    history.replaceState(history.state, '', location.pathname);
    goRoom(id);
  };
  // already on this page: open it here, before the router turns the link into a jump
  const onLink = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href^="/#room-"]');
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); goRoom(a.hash.slice(6));
  };
  on(document, 'click', onLink, { capture: true }); on(window, 'hashchange', byHash);
  setTimeout(byHash, 400);

  /* ---------- music player: every artist, one by one ----------
     It waits centred; the first touch slides it left and the artist steps in beside it. Play runs through
     the whole library, artist by artist, playlist by playlist; the wheel and ⏮ ⏭ step one artist. */
  const mp = card.querySelector<HTMLElement>('[data-mp]')!;
  if (innerWidth > 860) mp.classList.add('is-on'); // room for both from the start
  const lists = [...mp.querySelectorAll<HTMLElement>('[data-mp-list]')];
  const queue = [...mp.querySelectorAll<HTMLElement>('[data-mp-a]')];
  const idx = mp.querySelector<HTMLElement>('[data-mp-i]')!;
  const state = mp.querySelector<HTMLElement>('[data-mp-state]')!;
  const prog = mp.querySelector<HTMLElement>('[data-mp-prog]')!;
  const mpPh = mp.querySelector<HTMLImageElement>('[data-mp-ph]')!;
  const ini = mp.querySelector<HTMLElement>('[data-mp-ini]')!;
  const nm = mp.querySelector<HTMLElement>('[data-mp-name]')!;
  const md = mp.querySelector<HTMLElement>('[data-mp-mood]')!;
  const of = mp.querySelector<HTMLElement>('[data-mp-of]')!;
  const fig = mp.querySelector<HTMLElement>('[data-mp-now]')!;
  let cur = 0, playing = false, progTween: gsap.core.Tween | null = null;
  const wake = () => {
    if (mp.classList.contains('is-on')) return;
    mp.classList.add('is-on');
    if (openId === 'music') setTimeout(() => rope.start(), rm ? 0 : 720);
  };
  const show = (i: number) => {
    cur = (i + queue.length) % queue.length;
    const li = queue[cur], m = +li.dataset.m!;
    lists.forEach((l, k) => (l.hidden = k !== m));
    queue.forEach((q) => q.classList.toggle('is-cur', q === li));
    idx.textContent = String(m + 1);
    // keep the playing row in view on the little screen
    const ol = li.parentElement as HTMLElement, box = lists[m];
    const over = li.offsetTop + li.offsetHeight - (box.clientHeight - 6);
    ol.style.translate = `0 ${over > 0 ? -over : 0}px`;
    const inList = [...ol.children].indexOf(li);
    md.textContent = lists[m].querySelector('.mp__mood')!.textContent!;
    of.textContent = `${inList + 1} of ${ol.children.length} in this playlist · ${cur + 1}/${queue.length} overall`;
    nm.textContent = li.dataset.n!;
    const src = li.dataset.ph || '';
    if (src) mpPh.src = src; else mpPh.removeAttribute('src');
    ini.textContent = src ? '' : li.dataset.n!.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    mpPh.alt = src ? li.dataset.n! : '';
    if (!rm) animate(fig.querySelector('.mp__ph')!, { scale: [0.94, 1], rotate: [-2, 2] }, { type: 'spring', stiffness: 300, damping: 20 });
    if (playing) run();
  };
  const run = () => {
    progTween?.kill();
    progTween = gsap.fromTo(prog, { width: '0%' }, { width: '100%', duration: 3.2, ease: 'none', onComplete: () => show(cur + 1) });
  };
  const play = (force?: boolean) => {
    wake();
    playing = force ?? !playing;
    mp.classList.toggle('is-playing', playing && !rm);
    state.textContent = playing ? '▶ Playing' : '❚❚ Paused';
    if (playing) run(); else progTween?.kill();
  };
  const nextList = () => { const m = +queue[cur].dataset.m!; const n = queue.findIndex((q) => +q.dataset.m! === (m + 1) % lists.length); show(n < 0 ? 0 : n); };
  mp.querySelectorAll<HTMLElement>('[data-mp-step]').forEach((b) => on(b, 'click', () => { wake(); const st = b.dataset.mpStep!; st === 'menu' ? nextList() : show(cur + +st); }));
  mp.querySelectorAll<HTMLElement>('[data-mp-play]').forEach((b) => on(b, 'click', () => play()));
  queue.forEach((q, i) => on(q, 'click', () => { wake(); show(i); }));
  show(0);
  // turning the wheel: every 30° of rotation steps one artist
  const wheel = mp.querySelector<HTMLElement>('[data-mp-wheel]')!;
  let lastA: number | null = null, acc = 0;
  const ang = (e: PointerEvent) => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  on(wheel, 'pointerdown', (e: PointerEvent) => { if ((e.target as HTMLElement).closest('button')) return; wake(); lastA = ang(e); acc = 0; wheel.setPointerCapture(e.pointerId); });
  on(wheel, 'pointermove', (e: PointerEvent) => {
    if (lastA === null) return;
    const a = ang(e); let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360;
    lastA = a; acc += d;
    if (Math.abs(acc) >= 30) { show(cur + Math.sign(acc)); acc = 0; }
  });
  on(wheel, 'pointerup', () => (lastA = null));
  on(wheel, 'pointercancel', () => (lastA = null));
  cleanup(() => progTween?.kill());

  /* ---------- wired earphones: a verlet rope from the jack, splitting to two buds ---------- */
  const rope = (() => {
    const svg = mp.querySelector<SVGSVGElement>('[data-mp-cord]')!;
    const paths = [0, 1, 2].map((i) => svg.querySelector<SVGPathElement>(`[data-mp-c${i}]`)!);
    const buds = [...mp.querySelectorAll<HTMLElement>('[data-mp-bud]')];
    const jack = mp.querySelector<HTMLElement>('[data-mp-jack]')!;
    // the buds lie on the table where they were last dropped; the cord drapes from the jack to them
    const NM = 20, NB = 11, END = NB - 1;
    let main: Pt[] = [], left: Pt[] = [], right: Pt[] = [], seg = 16, raf = 0, drag: { i: number; x: number; y: number } | null = null;
    let rest: { x: number; y: number }[] = [];
    const local = (cx: number, cy: number) => { const r = mp.getBoundingClientRect(); return { x: cx - r.left, y: cy - r.top }; };
    const mk = (x: number, y: number): Pt => ({ x, y, px: x, py: y });
    const build = () => {
      const r = mp.getBoundingClientRect(), j = jack.getBoundingClientRect();
      const jx = j.left + j.width / 2 - r.left, jy = j.top - r.top;
      const narrow = r.width < 520, d = mp.querySelector<HTMLElement>('[data-mp-dev]')!.getBoundingClientRect();
      const dr = d.right - r.left, db = d.bottom - r.top;
      rest = narrow || !mp.classList.contains('is-on')
        ? [{ x: Math.min(r.width - 24, dr + 34), y: db - 70 }, { x: Math.min(r.width - 16, dr + 74), y: db - 30 }]
        : [{ x: dr + 40, y: db - 40 }, { x: dr + 96, y: db - 14 }];
      seg = Math.max(14, Math.hypot(rest[1].x - jx, rest[1].y - jy) / (NM + NB) * 1.35);
      main = Array.from({ length: NM }, (_, i) => mk(jx, jy + i * seg * 0.5));
      main[0].pin = true;
      const s = main[NM - 1];
      left = Array.from({ length: NB }, () => mk(s.x, s.y));
      right = Array.from({ length: NB }, () => mk(s.x, s.y));
      left[0] = right[0] = s;
    };
    const endOf = (i: number) => (i === 0 ? left : right)[END];
    const step = () => {
      const r = mp.getBoundingClientRect(), j = jack.getBoundingClientRect();
      main[0].x = j.left + j.width / 2 - r.left; main[0].y = j.top - r.top + 2;
      // the split point belongs to all three chains: integrate each point once, or the rope gains energy
      for (const p of new Set([...main, ...left, ...right])) {
        if (p.pin) continue;
        const vx = (p.x - p.px) * 0.96, vy = (p.y - p.py) * 0.96;
        p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 0.5;
        p.y = Math.min(p.y, r.height + 30); p.x = Math.max(-10, Math.min(r.width + 10, p.x));
      }
      [0, 1].forEach((i) => { const e = endOf(i), t = drag?.i === i ? drag : rest[i]; e.x = t.x; e.y = t.y; e.px = e.x; e.py = e.y; });
      const ends = new Set([endOf(0), endOf(1)]);
      for (let k = 0; k < 16; k++) for (const chain of [main, left, right]) {
        for (let i = 0; i < chain.length - 1; i++) {
          const a = chain[i], b = chain[i + 1];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - seg) / d / 2;
          const aFixed = !!a.pin, bFixed = ends.has(b);
          if (aFixed && bFixed) continue;
          if (!aFixed && !bFixed) { a.x += dx * diff; a.y += dy * diff; b.x -= dx * diff; b.y -= dy * diff; }
          else if (aFixed) { b.x -= dx * diff * 2; b.y -= dy * diff * 2; }
          else { a.x += dx * diff * 2; a.y += dy * diff * 2; }
        }
      }
      const d = (c: Pt[]) => c.reduce((s, p, i) => s + (i ? ` Q ${c[i - 1].x.toFixed(1)} ${c[i - 1].y.toFixed(1)} ${((p.x + c[i - 1].x) / 2).toFixed(1)} ${((p.y + c[i - 1].y) / 2).toFixed(1)}` : `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`), '');
      paths[0].setAttribute('d', d(main)); paths[1].setAttribute('d', d(left)); paths[2].setAttribute('d', d(right));
      [left, right].forEach((c, i) => { const e = c[END], p = c[END - 1]; buds[i].style.left = `${e.x}px`; buds[i].style.top = `${e.y}px`; buds[i].style.rotate = `${Math.atan2(e.y - p.y, e.x - p.x) * 180 / Math.PI + 90}deg`; });
      raf = requestAnimationFrame(step);
    };
    buds.forEach((b, i) => {
      on(b, 'pointerdown', (e: PointerEvent) => { b.setPointerCapture(e.pointerId); b.classList.add('is-drag'); drag = { i, ...local(e.clientX, e.clientY) }; });
      on(b, 'pointermove', (e: PointerEvent) => { if (drag?.i === i) Object.assign(drag, local(e.clientX, e.clientY)); });
      const up = () => { b.classList.remove('is-drag'); if (drag?.i === i) { rest[i] = { x: drag.x, y: drag.y }; drag = null; } };
      on(b, 'pointerup', up); on(b, 'pointercancel', up);
    });
    return {
      start() { cancelAnimationFrame(raf); requestAnimationFrame(() => { build(); raf = requestAnimationFrame(step); }); },
      stop() { cancelAnimationFrame(raf); },
    };
  })();
  cleanup(() => rope.stop());

  /* ---------- Se7en: what's in the box ---------- */
  const boxBtn = card.querySelector<HTMLButtonElement>('[data-box-btn]');
  const boxAns = card.querySelector<HTMLElement>('[data-box-ans]');
  if (boxBtn && boxAns) on(boxBtn, 'click', () => {
    const o = boxBtn.getAttribute('aria-expanded') !== 'true';
    boxBtn.setAttribute('aria-expanded', String(o));
    boxAns.hidden = !o;
    if (o && !rm) animate(boxAns, { opacity: [0, 1], y: [8, 0] }, { duration: 0.5, delay: 0.3 });
  });

  /* ---------- films & shows: the threads, the turns, the clocks ---------- */
  const tk = card.querySelector<HTMLElement>('[data-tk]');
  if (tk) {
    // point at a film and its colour script lights the room
    const house = tk.closest<HTMLElement>('.tc')!;
    tk.querySelectorAll<HTMLElement>('.tk__stub').forEach((t) => {
      const c = [...t.querySelectorAll<HTMLElement>('.tk__script i')].map((i) => i.style.background);
      if (c.length < 4) return;
      const light = () => ['--p1', '--p2', '--p3'].forEach((v, k) => house.style.setProperty(v, c[k + (k > 1 ? 1 : 0)]));
      on(t, 'pointerenter', light); on(t, 'click', light);
    });
    const also = tk.querySelector<HTMLElement>('[data-thread-also]')!;
    const alsoText: Record<string, string> = { turn: 'Same pull as Death Note, Monster and Vinland Saga.', time: 'Same pull as Your Name.', hurt: 'Same pull as Your Lie in April and Oyasumi Punpun.' };
    const items = [...tk.querySelectorAll<HTMLElement>('[data-th]')];
    const btns = [...tk.querySelectorAll<HTMLButtonElement>('[data-thread]')];
    const idle = also.textContent;
    btns.forEach((b) => on(b, 'click', () => {
      const id = b.dataset.thread!, was = b.getAttribute('aria-pressed') === 'true';
      btns.forEach((x) => x.setAttribute('aria-pressed', String(!was && x === b)));
      tk.classList.toggle('is-filter', !was);
      items.forEach((it) => it.classList.toggle('is-on', !was && it.dataset.th!.split(' ').includes(id)));
      also.textContent = was ? idle : alsoText[id];
      if (!was && !rm) animate(also, { opacity: [0, 1], y: [6, 0] }, { duration: 0.35 });
    }));

    // Jimmy McGill scrambles into Saul Goodman, and back
    const morph = tk.querySelector<HTMLElement>('[data-morph]');
    const bcs = morph?.closest<HTMLElement>('[data-tv]');
    if (morph && bcs) {
      let timer = 0;
      const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ$%&#';
      const to = (target: string) => {
        clearInterval(timer);
        if (rm) { morph.textContent = target; return; }
        const from = morph.textContent!; let f = 0; const len = Math.max(from.length, target.length);
        timer = window.setInterval(() => {
          f++;
          morph.textContent = Array.from({ length: len }, (_, i) => (f / 2 > i ? target[i] ?? '' : f > i * 0.6 ? glyphs[(Math.random() * glyphs.length) | 0] : from[i] ?? '')).join('');
          if (f / 2 > len) { clearInterval(timer); morph.textContent = target; }
        }, 34);
      };
      on(bcs, 'pointerenter', () => to(bcs.dataset.b!)); on(bcs, 'focus', () => to(bcs.dataset.b!));
      on(bcs, 'pointerleave', () => to(bcs.dataset.a!)); on(bcs, 'blur', () => to(bcs.dataset.a!));
      on(bcs, 'click', () => to(morph.textContent === bcs.dataset.b ? bcs.dataset.a! : bcs.dataset.b!));
      cleanup(() => clearInterval(timer));
    }
    // touch: tap to turn Dexter and Walter
    tk.querySelectorAll<HTMLElement>('[data-tv="flip"], [data-tv="arc"]').forEach((t) => on(t, 'click', () => t.classList.toggle('is-flip')));

    // Interstellar: an hour on Miller's planet is seven years on Earth
    const you = tk.querySelector<HTMLElement>('[data-dil-you]'), earth = tk.querySelector<HTMLElement>('[data-dil-earth]');
    const RATE = (7 * 365.25 * 86400) / 3600;
    let t0 = 0;
    const dil = window.setInterval(() => {
      if (openId !== 'films' || !you || !earth) { t0 = 0; return; }
      if (!t0) t0 = performance.now();
      const sec = (performance.now() - t0) / 1000, e = sec * RATE;
      you.textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
      const y = Math.floor(e / 31557600), d = Math.floor((e % 31557600) / 86400), h = Math.floor((e % 86400) / 3600);
      earth.textContent = y ? `${y} yr ${d} days` : `${d} days ${h} h`;
    }, 250);
    cleanup(() => clearInterval(dil));
  }

  /* ---------- anime and manga: pull a volume and its colour lights the room ---------- */
  const shNow = card.querySelector<HTMLElement>('[data-sh-now]')!, shRoom = shNow.closest<HTMLElement>('.tc')!;
  const px = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  card.querySelectorAll<HTMLElement>('[data-sh-t]').forEach((li) => {
    const pull = () => {
      if (shNow.textContent === li.dataset.shT) return;
      shNow.textContent = li.dataset.shT!;
      const im = li.querySelector('img');
      if (im?.complete && im.naturalWidth && px) { px.drawImage(im, 0, 0, 1, 1); const d = [...px.getImageData(0, 0, 1, 1).data].slice(0, 3), av = (d[0] + d[1] + d[2]) / 3; shRoom.style.setProperty('--p1', `rgb(${d.map((v) => Math.max(0, Math.min(255, Math.round(178 + (v - av) * 3.4)))).join(' ')})`); }
      if (!rm) animate(shNow, { opacity: [0, 1], x: [24, 0] }, { type: 'spring', stiffness: 260, damping: 24 });
    };
    on(li, 'pointerenter', pull); on(li, 'focus', pull); on(li, 'click', pull);
  });

  /* ---------- character select ---------- */
  const sel = card.querySelector<HTMLElement>('[data-sel]');
  if (sel) {
    const tiles = [...sel.querySelectorAll<HTMLElement>('[data-sel-it]')];
    const name = sel.querySelector<HTMLElement>('[data-sel-name]')!;
    const art = sel.querySelector<HTMLImageElement>('[data-sel-art]')!;
    const tag = sel.querySelector<HTMLElement>('[data-sel-tag]')!;
    const num = sel.querySelector<HTMLElement>('[data-sel-num]'), seek = sel.querySelector<HTMLElement>('[data-sel-seek]');
    const big = sel.querySelector<HTMLImageElement>('[data-sel-cover]');
    let cur = 0;
    const pick = (i: number, focus = false) => {
      cur = (i + tiles.length) % tiles.length;
      tiles.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1; });
      name.textContent = tiles[cur].dataset.name ?? tiles[cur].textContent;
      tag.textContent = tiles[cur].dataset.tag ?? '';
      const src = tiles[cur].dataset.art; art.hidden = !src; if (src) art.src = src;
      art.classList.toggle('is-logo', !!tiles[cur].dataset.logo);
      if (big) { big.hidden = !src; if (src) big.src = src; big.classList.toggle('is-logo', !!tiles[cur].dataset.logo); if (!rm) animate(big.parentElement!, { rotate: [-3, 4], scale: [0.94, 1] }, { type: 'spring', stiffness: 260, damping: 18 }); }
      if (num) num.textContent = String(cur + 1).padStart(2, '0');
      if (seek) seek.style.left = `calc(${(cur / Math.max(1, tiles.length - 1)) * 100}% - ${(cur / Math.max(1, tiles.length - 1)) * 22}px)`;
      if (focus) tiles[cur].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focus) tiles[cur].focus();
      if (!rm) { animate(art, { opacity: [0.15, art.classList.contains('is-logo') ? 0.9 : 0.6], scale: [1.06, 1] }, { duration: 0.45 }); animate(name, { opacity: [0, 1], y: [10, 0] }, { duration: 0.3 }); }
    };
    tiles.forEach((t, i) => { on(t, 'click', () => pick(i)); if (!coarse) on(t, 'pointerenter', () => pick(i)); });
    sel.querySelectorAll<HTMLElement>('[data-sel-step]').forEach((b) => on(b, 'click', () => pick(cur + +b.dataset.selStep!)));
    on(sel, 'keydown', (e: KeyboardEvent) => {
      // up / down hop between the two rows, to the tile at the same place
      const rows = [...sel.querySelectorAll<HTMLElement>('.ps__tiles')].map((r) => [...r.children] as HTMLElement[]);
      const ri = rows.findIndex((r) => r.includes(tiles[cur])), ci = rows[ri]?.indexOf(tiles[cur]) ?? 0;
      const hop = (d: number) => { const r = rows[(ri + d + rows.length) % rows.length]; return tiles.indexOf(r[Math.min(ci, r.length - 1)]) - cur; };
      const m: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: hop(1), ArrowUp: hop(-1) };
      if (m[e.key] !== undefined) { e.preventDefault(); pick(cur + m[e.key], true); }
    });
    // a real gamepad browses the library too
    let was = 0;
    const padTimer = window.setInterval(() => {
      if (openId !== 'games') return;
      const g = navigator.getGamepads?.().find((x) => x?.connected); if (!g) return;
      const d = g.buttons[15]?.pressed || g.axes[0] > 0.6 ? 1 : g.buttons[14]?.pressed || g.axes[0] < -0.6 ? -1 : 0;
      if (d && d !== was) pick(cur + d, true);
      was = d;
    }, 80);
    cleanup(() => clearInterval(padTimer));
  }

  /* ---------- tools: the keycaps answer your real keyboard ---------- */
  const caps = [...card.querySelectorAll<HTMLElement>('[data-kc] kbd')];
  const hit = (e: KeyboardEvent, v: boolean) => { if (openId === 'tools' && e.key.length === 1) caps.forEach((c) => c.textContent!.trim()[0].toLowerCase() === e.key.toLowerCase() && c.classList.toggle('is-down', v)); };
  on(window, 'keydown', (e: KeyboardEvent) => hit(e, true)); on(window, 'keyup', (e: KeyboardEvent) => hit(e, false));

  /* ---------- breaking and rebuilding: point at a name and it comes apart, then back ---------- */
  if (!rm) card.querySelectorAll<HTMLElement>('.tc--break .atm__built a').forEach((a) => {
    const b = a.querySelector('b')!, t = b.textContent!;
    b.setAttribute('aria-hidden', 'true'); a.setAttribute('aria-label', `${t}. ${a.querySelector('span')!.textContent}`);
    b.replaceChildren(...[...t].map((c) => Object.assign(document.createElement('span'), { className: 'ch', textContent: c === ' ' ? '\u00a0' : c })));
    const ch = [...b.children] as HTMLElement[];
    const set = (k: number) => ch.forEach((c, i) => (c.style.transform = k ? `translate(${(i * 0.11).toFixed(2)}em, ${(i % 2 ? 0.09 : -0.07).toFixed(2)}em) rotate(${((i % 3) - 1) * 9}deg)` : ''));
    on(a, 'pointerenter', () => set(1)); on(a, 'pointerleave', () => set(0)); on(a, 'focus', () => set(1)); on(a, 'blur', () => set(0));
  });

  /* ---------- kinetic word ---------- */
  card.querySelectorAll<HTMLElement>('[data-kin]').forEach((w) => {
    const chars = [...w.textContent!].map((c) => `<span style="display:inline-block">${c}</span>`).join('');
    w.innerHTML = `<span>${chars}</span>`;
    const host = w.closest('.dz__w')!;
    if (!rm) on(host, 'pointerenter', () => animate(w.querySelectorAll('span span'), { y: [0, -14, 0], rotate: [0, -8, 0], scaleY: [1, 1.25, 1] }, { delay: (i: number) => i * 0.045, duration: 0.6 } as any));
  });

  /* ---------- viewfinder ---------- */
  const vf = card.querySelector<HTMLElement>('.ph__vf');
  const focus = card.querySelector<HTMLElement>('[data-ph-focus]');
  if (vf && focus) on(vf, 'pointermove', (e: PointerEvent) => {
    const onBtn = !!(e.target as HTMLElement).closest('button');
    focus.style.opacity = onBtn ? '0' : '';
    if (onBtn) return;
    const r = vf.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    focus.style.left = `${x * 100}%`; focus.style.top = `${y * 100}%`;
    const d = Math.min(...[[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 2 / 3]].map(([a, b]) => Math.hypot(x - a, y - b)));
    vf.style.setProperty('--o', (0.9 - Math.min(1, d * 5) * 0.6).toFixed(2));
    focus.classList.toggle('ok', d < 0.06);
  });

  /* ---------- photo strip: shutter blink between frames ---------- */
  const ph = card.querySelector<HTMLElement>('[data-photos]');
  if (ph) {
    const frs = [...ph.querySelectorAll<HTMLElement>('[data-ph-fr]')];
    const ths = [...ph.querySelectorAll<HTMLButtonElement>('[data-ph-th]')];
    const when = ph.querySelector<HTMLElement>('[data-ph-when]')!;
    const shut = ph.querySelector<HTMLElement>('[data-ph-shut]')!;
    let cur = 0;
    const show = (i: number) => {
      i = (i + frs.length) % frs.length; if (i === cur) return;
      const swap = () => {
        frs[cur].hidden = true; frs[i].hidden = false; cur = i;
        when.textContent = ths[i].getAttribute('aria-label')!.split(', ').pop()!;
        ths.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
      };
      if (rm) return swap();
      animate(shut, { opacity: [0, 1] }, { duration: 0.08 }).then(() => { swap(); animate(shut, { opacity: [1, 0] }, { duration: 0.22 }); });
    };
    ths.forEach((t, i) => on(t, 'click', () => show(i)));
    const move = (d: number) => { const n = (cur + d + frs.length) % frs.length; show(n); ths[n].scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    ph.querySelectorAll<HTMLButtonElement>('[data-ph-step]').forEach((b) => on(b, 'click', () => move(Number(b.dataset.phStep))));
    // swipe across the viewfinder on touch
    const pv = ph.querySelector<HTMLElement>('.ph__vf')!;
    let sx = 0, sy = 0;
    on(pv, 'pointerdown', (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; });
    on(pv, 'pointerup', (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || (e.target as HTMLElement).closest('button')) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
    });
    on(ph, 'keydown', (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); const n = (cur + (e.key === 'ArrowRight' ? 1 : -1) + frs.length) % frs.length;
      show(n); if ((document.activeElement as HTMLElement)?.closest('.ph__strip')) ths[n].focus(); ths[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  /* ---------- sketchbook: paper you can hold ----------
     One loop owns the top page. It is a light rigid sheet: you hold it at the point you grabbed, a spring
     ties that point to your hand, so a page grabbed by the corner swings round behind it. Moving air bends
     it, the desk slows it once you let go. Nothing snaps back: nudge it and it stays where you left it,
     flick it and it slides off the desk and is gone. When every page has gone, the pile is set down again. */
  const sk = card.querySelector<HTMLElement>('[data-sk]');
  if (sk) {
    const stack = sk.querySelector<HTMLElement>('.sk__stack')!;
    const pgs = [...sk.querySelectorAll<HTMLElement>('[data-sk-pg]')];
    const idx = sk.querySelector<HTMLElement>('[data-sk-i]')!, alt = sk.querySelector<HTMLElement>('[data-sk-alt]')!;
    const D = Math.PI / 180;
    let gone = 0;
    const caption = () => { const t = pgs[gone]; if (!t) return; idx.textContent = String(gone + 1); alt.textContent = t.querySelector('img')!.alt; };
    // body state of the page in play
    type Body = { el: HTMLElement; x: number; y: number; a: number; vx: number; vy: number; va: number; rx: number; ry: number; lift: number; fade: number; w: number; h: number };
    let b: Body | null = null;
    const body = (): Body | null => {
      const el = pgs[gone]; if (!el) return null;
      if (b?.el === el) return b;
      const t = parseFloat(getComputedStyle(el).getPropertyValue('--t')) || 0;
      el.style.rotate = '0deg';
      return (b = { el, x: 0, y: 0, a: t * D, vx: 0, vy: 0, va: 0, rx: 0, ry: 0, lift: 0, fade: 1, w: el.offsetWidth, h: el.offsetHeight });
    };
    // hand: where the pointer is (stack centre = 0,0) and which point of the page it holds (page frame)
    let hand: { px: number; py: number; gx: number; gy: number; id: number; t0: number; sx: number; sy: number; moved: boolean } | null = null;
    let hover: { u: number; v: number } | null = null;
    let raf = 0, last = 0;
    const local = (e: PointerEvent) => { const r = stack.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; };
    const draw = (p: Body) => {
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${(p.a / D).toFixed(2)}deg) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) scale(${(1 + p.lift * 0.035).toFixed(4)})`;
      p.el.style.setProperty('--lift', p.lift.toFixed(3));
      p.el.style.setProperty('--bend', Math.min(1, Math.hypot(p.rx, p.ry) / 18).toFixed(3));
      p.el.style.setProperty('--bx', `${(50 - p.ry * 2).toFixed(1)}%`); p.el.style.setProperty('--by', `${(50 + p.rx * 2).toFixed(1)}%`);
      p.el.style.opacity = p.fade.toFixed(3);
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const step = (now: number) => {
      raf = 0;
      const p = b; if (!p) return;
      const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      if (hand) {
        // the held point, in the stack frame, and how fast it is moving
        const rx = hand.gx * ca - hand.gy * sa, ry = hand.gx * sa + hand.gy * ca;
        const vpx = p.vx - p.va * ry, vpy = p.vy + p.va * rx;
        const k = 260, c = 22;
        const fx = k * (hand.px - (p.x + rx)) - c * vpx, fy = k * (hand.py - (p.y + ry)) - c * vpy;
        const I = (p.w * p.w + p.h * p.h) / 12;
        p.vx += fx * dt; p.vy += fy * dt;
        p.va += ((rx * fy - ry * fx) / I) * dt * 0.9;
        p.vx *= Math.exp(-2.5 * dt); p.vy *= Math.exp(-2.5 * dt); p.va *= Math.exp(-5 * dt);
      } else {
        // sliding on the desk: friction, no pull back
        p.vx *= Math.exp(-2.6 * dt); p.vy *= Math.exp(-2.6 * dt); p.va *= Math.exp(-3.2 * dt);
      }
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      // air under a moving sheet lifts its trailing edge; held or hovered, it leans toward the hand
      let trx = Math.max(-22, Math.min(22, -p.vy * 0.018)), tryy = Math.max(-26, Math.min(26, p.vx * 0.018));
      if (!hand && hover && Math.hypot(p.vx, p.vy) < 30) { trx = (0.5 - hover.v) * 10; tryy = (hover.u - 0.5) * 12; }
      const tl = hand ? 1 : hover ? 0.25 : 0;
      const e = 1 - Math.exp(-(hand ? 14 : 9) * dt);
      p.rx += (trx - p.rx) * e; p.ry += (tryy - p.ry) * e;
      p.lift += (tl - p.lift) * (1 - Math.exp(-(tl > p.lift ? 16 : 7) * dt));
      // off the desk: let it go
      const far = Math.hypot(p.x, p.y) > Math.max(p.w, p.h) * 0.62;
      if (!hand && far) p.fade = Math.max(0, p.fade - dt * 4);
      draw(p);
      if (p.fade <= 0) return void drop(p);
      const moving = hand || Math.hypot(p.vx, p.vy) > 2 || Math.abs(p.va) > 0.01 || Math.abs(p.rx - trx) > 0.05 || Math.abs(p.ry - tryy) > 0.05 || Math.abs(p.lift - tl) > 0.003 || (far && p.fade > 0);
      if (moving) { raf = requestAnimationFrame(step); }
    };
    const drop = (p: Body) => {
      p.el.classList.add('is-gone');
      b = null; gone++; caption();
      if (gone >= pgs.length) setTimeout(restack, 400);
    };
    const restack = () => {
      gone = 0; caption();
      pgs.forEach((p, i) => {
        p.classList.remove('is-gone'); p.style.transform = ''; p.style.rotate = ''; p.style.opacity = '';
        ['--lift', '--bend', '--bx', '--by'].forEach((v) => p.style.removeProperty(v));
        if (!rm) animate(p, { y: [-50, 0], opacity: [0, 1] }, { delay: (pgs.length - i) * 0.06, duration: 0.55, ease: [0.22, 1, 0.36, 1] });
      });
    };
    // a flick with no drag (tap, button): send it off to the side
    const toss = (dir = 1) => {
      const p = body(); if (!p) return;
      if (rm) return void drop(p);
      p.vx = dir * 2300; p.vy = -380 + Math.random() * 200; p.va = dir * (3 + Math.random() * 2);
      kick();
    };
    on(sk.querySelector('[data-sk-next]')!, 'click', () => toss(1));
    on(stack, 'pointerdown', (e: PointerEvent) => {
      if (e.button !== 0) return;
      const p = body(); if (!p) return;
      e.preventDefault();
      try { stack.setPointerCapture(e.pointerId); } catch { /* synthetic or already gone */ }
      document.documentElement.classList.add('is-grabbing');
      const q = local(e), dx = q.x - p.x, dy = q.y - p.y, ca = Math.cos(-p.a), sa = Math.sin(-p.a);
      hand = { px: q.x, py: q.y, gx: dx * ca - dy * sa, gy: dx * sa + dy * ca, id: e.pointerId, t0: performance.now(), sx: q.x, sy: q.y, moved: false };
      if (rm) return;
      kick();
    });
    on(stack, 'pointermove', (e: PointerEvent) => {
      const q = local(e);
      if (hand && e.pointerId === hand.id) {
        hand.px = q.x; hand.py = q.y;
        if (Math.hypot(q.x - hand.sx, q.y - hand.sy) > 6) hand.moved = true;
        if (rm) { const p = b; if (p) { p.x = q.x - hand.sx; p.y = q.y - hand.sy; draw(p); } return; }
        kick(); return;
      }
      if (coarse || rm) return;
      const p = body(); if (!p) return;
      hover = { u: (q.x - p.x) / p.w + 0.5, v: (q.y - p.y) / p.h + 0.5 };
      kick();
    });
    on(stack, 'pointerleave', () => { hover = null; if (b) kick(); });
    const release = (e: PointerEvent) => {
      if (!hand || e.pointerId !== hand.id) return;
      const h = hand; hand = null;
      document.documentElement.classList.remove('is-grabbing');
      const p = b; if (!p) return;
      if (!h.moved && performance.now() - h.t0 < 280) return void toss(h.gx < 0 ? -1 : 1);
      if (rm) { if (Math.hypot(p.x, p.y) > Math.max(p.w, p.h) * 0.3) drop(p); return; }
      kick();
    };
    on(stack, 'pointerup', release); on(stack, 'pointercancel', release);
  }

  if (rm) return;

  /* ---------- the flight ---------- */
  const items: Item[] = [...atm.querySelectorAll<HTMLElement>('[data-atm-item]')].map((el) => ({
    el, kind: el.dataset.kind!, x: +el.dataset.x!, y: +el.dataset.y!, z: +el.dataset.z!, seen: false,
  }));
  const objs = items.filter((i) => i.kind === 'obj');
  const intro = atm.querySelector<HTMLElement>('[data-atm-intro]')!;
  const sky = atm.querySelector<HTMLElement>('[data-atm-sky]')!;
  const alt = atm.querySelector<HTMLElement>('[data-atm-alt]')!;
  const P = 900; // must match CSS perspective
  // nothing may grow past these scales on its way past the camera: beyond them a sprite turns soft,
  // so it fades out first (scale = P / (P - z))
  const OBJ_MAX = 1.55, CLOUD_MAX = 2.1;
  const zAt = (s: number) => P - P / s;

  let W = innerWidth, H = innerHeight, DEPTH = 0;
  const measure = () => { W = innerWidth; H = innerHeight; DEPTH = W < 760 ? 2600 : 3600; };
  measure();
  on(window, 'resize', measure);

  // the flight ends soon after the last object has gone by: 319 is where it has faded, 900 the gathering
  const END = () => 319 + 300 + Math.max(...objs.map((o) => o.z)) * DEPTH + 900;
  const cam = { z: 0, mx: 0, my: 0, tx: 0, ty: 0 };
  if (!coarse) on(window, 'pointermove', (e: PointerEvent) => { cam.tx = e.clientX / W - 0.5; cam.ty = e.clientY / H - 0.5; });

  const st = ScrollTrigger.create({ trigger: atm, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (self) => { cam.z = self.progress * END(); } });
  cleanup(() => st.kill());

  gsap.fromTo(sky, { background: 'linear-gradient(180deg, #cfe0f8 0%, #eef4fd 70%)' }, {
    background: 'linear-gradient(180deg, #3f78d8 0%, #9cc0f2 75%)', ease: 'none',
    scrollTrigger: { trigger: atm, start: 'top top', end: 'bottom bottom', scrub: true },
  });
  gsap.to(intro, { z: -600, yPercent: -10, opacity: 0, ease: 'power1.in', scrollTrigger: { trigger: atm, start: 'top top', end: '12% top', scrub: true } });
  gsap.set(intro, { transformPerspective: P });
  const outro = atm.querySelector<HTMLElement>('[data-atm-outro]')!;
  const zMax = Math.max(...objs.map((o) => o.z));

  let visible = false;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(atm);
  // covers live in a closed dialog, where lazy images never load. Fetch them as the section comes near, so a card opens full
  const warm = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    warm.disconnect();
    card.querySelectorAll<HTMLImageElement>('img[loading="lazy"]:not(.ph__img)').forEach((i) => (i.loading = 'eager'));
  }, { rootMargin: '120% 0px' });
  warm.observe(atm);
  cleanup(() => warm.disconnect());
  cleanup(() => io.disconnect());

  const objFade = [zAt(OBJ_MAX * 0.82), zAt(OBJ_MAX)];
  const cloudFade = [zAt(CLOUD_MAX * 0.7), zAt(CLOUD_MAX)];
  const NOOK = [[0.02, -0.36], [0.33, -0.33], [0.2, -0.17], [0.32, 0.17], [0.02, 0.2], [0.24, 0.34], [-0.1, 0.36], [-0.32, 0.19], [-0.17, -0.18], [-0.32, -0.35]];
  let ring = false;
  const frame = () => {
    if (!visible || card.open) return;
    const gone = objFade[1] + 300 + zMax * DEPTH;
    cam.mx += (cam.tx - cam.mx) * 0.05;
    cam.my += (cam.ty - cam.my) * 0.05;
    let found = 0;
    // once the last one has gone by, all ten come back and stand around the last line
    const back = Math.min(1, Math.max(0, (cam.z - gone) / 520));
    if ((back > 0) !== ring) { ring = back > 0; atm.classList.toggle('is-ring', ring); }
    for (const it of items) {
      const z = -(it.z * DEPTH) - 300 + cam.z;
      const [f0, f1] = it.kind === 'cloud' ? cloudFade : objFade;
      if (back > 0 && it.kind === 'obj') {
        const n = objs.indexOf(it), a = ((n + 0.5) / objs.length) * Math.PI * 2 - Math.PI / 2, late = Math.min(1, Math.max(0, back * 1.7 - n * 0.07)), e = 1 - (1 - late) ** 3;
        // wide screens: a ring. Phones: two loose rows above the line and two below, so nothing sits on it
        const nook = NOOK[n % 10], px = W < 760 ? nook[0] : Math.cos(a) * 0.41, py = W < 760 ? nook[1] : Math.sin(a) * 0.34, far = 1 + (1 - e) * 1.1;
        it.el.style.visibility = late > 0 ? '' : 'hidden';
        it.el.style.opacity = e.toFixed(3); it.el.style.pointerEvents = e > 0.6 ? '' : 'none';
        it.el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${(px * W * far - cam.mx * 40).toFixed(1)}px, ${(py * H * far - cam.my * 28).toFixed(1)}px, 0)`;
        it.seen = true; found++; continue;
      }
      if (z >= f1) { it.el.style.visibility = 'hidden'; if (it.kind === 'obj') { it.seen = true; found++; } continue; }
      it.el.style.visibility = '';
      const x = ((it.x - 50) / 100) * W * (W < 760 ? 0.74 : 1.1) - cam.mx * 60 * (1 + z / P);
      const y = ((it.y - 50) / 100) * H * 1.05 - cam.my * 40 * (1 + z / P);
      it.el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px)`;
      const near = z > f0 ? 1 - (z - f0) / (f1 - f0) : 1; // fade before it can go soft
      if (it.kind === 'cloud') {
        const far = Math.min(1, (z + DEPTH * 1.1) / (DEPTH * 0.5));
        it.el.style.opacity = Math.max(0, far * near).toFixed(3);
      } else {
        // only the next few arrive at once: an object fades in over the last stretch before it is near,
        // so the far distance never fills up with tiny icons and unreadable labels
        const win = W < 760 ? 1050 : 1350;
        const far = Math.min(1, Math.max(0, (z + win) / 420));
        const o = far * near * Math.min(1, Math.max(0, (cam.z - 240) / 360));
        it.el.style.opacity = Math.max(0, o).toFixed(3);
        it.el.style.pointerEvents = o > 0.4 ? '' : 'none';
        if (z > -260) { it.seen = true; found++; } else if (it.seen) found++;
      }
    }
    // the outro only arrives once the last object has gone past the camera
    const oo = Math.min(1, Math.max(0, (cam.z - gone) / 320));
    outro.style.opacity = oo.toFixed(3);
    outro.style.transform = `translateY(${((1 - oo) * 40).toFixed(1)}px)`;
    alt.textContent = String(Math.round(cam.z * 1.4)).padStart(4, '0');
  };
  gsap.ticker.add(frame);
  cleanup(() => gsap.ticker.remove(frame));
  frame();
});
