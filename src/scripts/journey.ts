// The teardown. Scroll is the hand: it opens the controller in the hero, drops each part, a craft,
// on the works it carried (one part can serve any number of folders), and closes everything in the footer.
// Poses are derived from where the page's own elements are, so layout stays the only source of truth.
import type * as T from 'three';
import { gsap, onPage, reduced, touch } from './core';
import { play } from './sound';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
declare global { interface Window { __hgRig?: boolean } }

onPage(({ cleanup }) => {
  const hx = document.querySelector<HTMLElement>('[data-hx]');
  if (!hx) return;
  const q = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<E>(s);
  const pin = q('[data-hx-pin]')!, canvas = q<HTMLCanvasElement>('[data-rig]')!, tagsEl = q('[data-tags]')!;
  const l1 = q('[data-l1]')!, l2 = q('[data-l2]')!, sky = q('[data-sky]')!, base = q('.hx__base', hx)!, hi = q('.hx__hi', hx)!;
  const html = document.documentElement;
  const rm = reduced(), small = innerWidth < 860 || touch();
  const settle = () => { window.__hgRig = true; document.dispatchEvent(new CustomEvent('hg:rig')); };

  const goTo = (el: Element | null) => { if (!el) return; window.__lenis ? window.__lenis.scrollTo(el as HTMLElement, { duration: 1.9, offset: -8 }) : el.scrollIntoView({ behavior: rm ? 'auto' : 'smooth' }); };
  const jump = (e: Event) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-tag], [data-to-work]'); if (!a?.hash || a.pathname !== location.pathname) return; // a work that only lives on /work: let the link through
    e.preventDefault(); goTo(document.querySelector(a.hash));
  };
  hx.addEventListener('click', jump); tagsEl.addEventListener('click', jump);

  // split "apart" so its letters can do what the word says
  const apart = q('[data-apart]', hx)!, word = apart.textContent ?? '';
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = word;
  apart.replaceChildren(sr, ...[...word].map((c) => Object.assign(document.createElement('span'), { className: 'ch', textContent: c, ariaHidden: 'true' })));
  const chars = [...apart.querySelectorAll<HTMLElement>('.ch')], mid = (chars.length - 1) / 2;

  if (rm) { settle(); return; }

  /* arrival */
  const intro = { v: 0 };
  const booted = () => {
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from(sky, { scale: 1.1, duration: 2.4, ease: 'power2.out' }, 0)
      .to(intro, { v: 1, duration: 1.7, ease: 'back.out(1.35)' }, 0.05)
      .from([l1.children, l2.children], { yPercent: 60, opacity: 0, duration: 1.4, stagger: 0.09 }, 0.25)
      .from(hx.querySelectorAll('[data-in]'), { y: 18, opacity: 0, duration: 1.1, stagger: 0.07 }, 0.75)
      .fromTo('[data-better]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1, ease: 'power2.inOut' }, 1.2);
  };
  if (html.classList.contains('booting')) document.addEventListener('hg:booted', booted, { once: true }); else intro.v = 1;

  /* pointer, drag, press */
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1 };
  const spin = { x: 0, y: 0, vx: 0, vy: 0, drag: false, moved: 0, lx: 0, ly: 0 };
  // the Qyverix folder holds the whole controller: which parts are solid, how far it is open, the burst of a switch
  const INNER: Record<string, string> = { motors: 'engineering', battery: 'engineering', pads: 'interaction' };
  const all = q('[data-dock-all]'), allItem = all?.closest<HTMLElement>('[data-fd-item]');
  const crafts = () => allItem?.querySelector<HTMLElement>('[data-qp]:not([hidden])')?.dataset.crafts?.split(' ') ?? [];
  let solid = new Set(crafts());
  let parted = false;
  const look = { hold: solid.size > 6 ? 0 : 0.5, burst: 0 }, isSolid = (id: string) => solid.size > 6 || solid.has(INNER[id] ?? id);
  const onParts = (e: Event) => {
    const next = new Set((e as CustomEvent<string[]>).detail);
    gsap.killTweensOf(look);
    gsap.timeline().to(look, { burst: 0.85, duration: 0.34, ease: 'power3.out' }).add(() => { solid = next; }).to(look, { burst: 0, hold: next.size > 6 ? 0 : 0.5, duration: 1.05, ease: 'back.out(1.5)' }, '+=0.08');
  };
  const onHot = (e: Event) => { hot = (e as CustomEvent<string>).detail; gsap.to(look, { hold: hot || solid.size <= 6 ? 0.5 : 0, duration: 0.7, ease: 'power3.out', delay: hot ? 0 : 0.25, overwrite: 'auto' }); };
  document.addEventListener('hg:parts', onParts); document.addEventListener('hg:hot', onHot);
  cleanup(() => { document.removeEventListener('hg:parts', onParts); document.removeEventListener('hg:hot', onHot); gsap.killTweensOf(look); });
  const press: Record<string, number> = {}, held: Record<string, number> = {};
  let hot = '', over = false, near = '', pulse = 0, pulseV = 0, p = -1, stageRect = { x: 0, y: 0, w: 0, h: 0 }, open = 0;
  const hitTest = () => { over = Math.abs(ptr.px - stageRect.x) < stageRect.w / 2 && Math.abs(ptr.py - stageRect.y) < stageRect.h / 2; };
  const move = (e: PointerEvent) => {
    ptr.x = e.clientX / innerWidth - 0.5; ptr.y = e.clientY / innerHeight - 0.5; ptr.px = e.clientX; ptr.py = e.clientY;
    if (!spin.drag) return;
    const dx = e.clientX - spin.lx, dy = e.clientY - spin.ly; spin.lx = e.clientX; spin.ly = e.clientY; spin.moved += Math.abs(dx) + Math.abs(dy);
    spin.vy = dx * 0.0085; spin.vx = dy * 0.006; spin.y += spin.vy; spin.x += spin.vx;
  };
  const down = (e: PointerEvent) => {
    ptr.px = e.clientX; ptr.py = e.clientY; hitTest();
    if (!over || e.button || (e.target as HTMLElement).closest('a, button, dialog')) return;
    spin.drag = true; spin.moved = 0; spin.lx = e.clientX; spin.ly = e.clientY; pin.classList.add('is-grab'); html.style.userSelect = 'none';
  };
  const up = () => {
    if (!spin.drag) return; spin.drag = false; pin.classList.remove('is-grab'); html.style.userSelect = '';
    if (spin.moved > 6) return;
    if (near) { press[near] = 1; setTimeout(() => (press[near] = 0), 130); } else if (open < 0.2) pulseV += 0.078; // a tap on the body pops it open for a moment
  };
  const cancel = () => { spin.drag = false; html.style.userSelect = ''; pin.classList.remove('is-grab'); };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  tagsEl.addEventListener('pointerover', (e) => (hot = (e.target as HTMLElement).closest<HTMLElement>('[data-tag]')?.dataset.tag ?? ''));
  tagsEl.addEventListener('pointerout', () => (hot = ''));
  tagsEl.addEventListener('focusin', (e) => (hot = (e.target as HTMLElement).dataset.tag ?? '')); tagsEl.addEventListener('focusout', () => (hot = ''));

  // a real gamepad drives the 3D one: sticks, buttons, bumpers; squeezing the triggers opens it
  const toast = q('[data-padtoast]');
  const padOn = () => { if (!toast) return; toast.textContent = 'Controller connected. Squeeze both triggers.'; toast.classList.add('on'); setTimeout(() => toast.classList.remove('on'), 4200); };
  addEventListener('gamepadconnected', padOn);
  const PADMAP: Record<number, string> = { 0: 'btn2', 1: 'btn1', 2: 'btn3', 3: 'btn0', 4: 'bumperL', 5: 'bumperR', 10: 'stickL', 11: 'stickR' };

  let dead = false, dispose = () => {};
  cleanup(() => { dead = true; dispose(); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('gamepadconnected', padOn); html.classList.remove('rig-live', 'rig-docks'); });

  /* text follows the same progress even while (or if) the 3D is not there */
  const heroP = () => { const r = hx.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
  const type = (v: number) => {
    const fs = parseFloat(getComputedStyle(l1).fontSize), a = ramp(v, 0.02, 0.34), gone = ramp(v, 0.3, 0.46);
    chars.forEach((c, i) => (c.style.transform = `translate(${((i - mid) * fs * 0.2 * a + (small ? 0 : fs * 0.42 * a)).toFixed(1)}px, ${((i % 2 ? -1 : 1) * fs * 0.09 * a).toFixed(1)}px) rotate(${((i - mid) * 7 * a).toFixed(1)}deg)`));
    l1.style.transform = `translateY(${(-fs * 0.35 * a - gone * innerHeight * 0.3).toFixed(1)}px)`; l1.style.opacity = String(1 - gone);
    const b = ramp(v, 0.03, 0.2); l2.style.transform = `translateY(${(b * fs * 0.6).toFixed(1)}px)`; l2.style.opacity = String(1 - b);
    hi.style.translate = `0 ${-ramp(v, 0.02, 0.14) * 60}px`; hi.style.scale = '1'; hi.style.visibility = v > 0.13 ? 'hidden' : '';
    base.style.translate = `0 ${ramp(v, 0.02, 0.16) * 120}px`; base.style.visibility = v > 0.16 ? 'hidden' : '';
    sky.style.translate = `${ptr.sx * -14}px ${ptr.sy * -10 - v * innerHeight * 0.03}px`;
  };

  (async () => {
    const { loadRig, gl: THREE } = await import('./rig');
    let renderer: T.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { settle(); return; }
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !small; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const rig = await loadRig(renderer, small).catch(() => null);
    if (dead || !rig) { renderer.dispose(); settle(); return; }
    if (small) { pin.append(canvas); canvas.classList.add('is-local'); }

    const scene = new THREE.Scene(); scene.environment = rig.env; scene.environmentIntensity = small ? 1.05 : 0.86;
    const FOV = 26, D = 12, cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60); cam.position.z = D;
    const WH = 2 * Math.tan((FOV * Math.PI) / 360) * D;
    const key = new THREE.DirectionalLight('#fffaf2', 2.5); key.position.set(-4, 7, 7); scene.add(key);
    if (!small) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 4, bottom: -4, near: 1, far: 22 }); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.014; }
    rig.units.forEach((u) => scene.add(u.group));

    let W = 0, H = 0, tall = false;
    const size = () => { const r = small ? pin.getBoundingClientRect() : { width: html.clientWidth, height: innerHeight }; W = r.width; H = r.height; tall = W / H < 0.85; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.6)); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); rig.spread(tall); };
    size(); addEventListener('resize', size);

    const part = Object.fromEntries(rig.units.flatMap((u) => u.parts.map((x) => [x.name, x])));
    const docks = small ? [] : [...document.querySelectorAll<HTMLElement>('[data-dock]')].map((el, i) => ({ i, el, id: el.dataset.dock!, item: el.closest<HTMLElement>('[data-fd-item]')!, next: (el.closest('[data-fd-item]')?.nextElementSibling ?? null) as HTMLElement | null }));
    const foot = small ? null : q('[data-ft-rig]');
    if (!small && (docks.length || all)) html.classList.add('rig-docks');
    const tags = [...tagsEl.querySelectorAll<HTMLElement>('[data-tag]')].map((el) => ({ el, id: el.dataset.tag!, w: el.offsetWidth, h: el.offsetHeight, at: el.dataset.at!.split(',').map(Number) }));

    const m = new THREE.Matrix4(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), e1 = new THREE.Euler(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), sc = new THREE.Vector3();
    const heat: Record<string, number> = {}; let snapped = false, lastFoot = 0;
    const X = (px: number) => ((px - W / 2) / H) * WH, Y = (py: number) => (-(py - H / 2) / H) * WH;
    const toScreen = (o: T.Vector3) => { v2.copy(o).project(cam); return [(v2.x * 0.5 + 0.5) * W, (-v2.y * 0.5 + 0.5) * H] as const; };

    const frame = (time: number, dtms: number) => {
      const dt = Math.min(dtms / 16.7, 3), k = 1 - Math.pow(1 - 0.13, dt);
      const hr = hx.getBoundingClientRect(), raw = clamp(-hr.top / (hr.height - innerHeight));
      p = p < 0 ? raw : p + (raw - p) * k; type(p);
      ptr.sx += (ptr.x - ptr.sx) * 0.07 * dt; ptr.sy += (ptr.y - ptr.sy) * 0.07 * dt;
      if (!spin.drag) { spin.y += spin.vy * dt; spin.x += spin.vx * dt; spin.vy *= Math.pow(0.93, dt); spin.vx *= Math.pow(0.9, dt); if (Math.abs(spin.vy) < 0.004) { const home = Math.round(spin.y / (2 * Math.PI)) * 2 * Math.PI; spin.y += (home - spin.y) * 0.045 * dt; spin.x += -spin.x * 0.05 * dt; } }
      spin.x = clamp(spin.x, -1.1, 1.1);

      // gamepad
      const pad = navigator.getGamepads?.().find((g) => g?.connected && g.mapping === 'standard'); let squeeze = 0;
      if (pad) { for (const b in PADMAP) held[PADMAP[b]] = pad.buttons[b]?.value ?? 0; squeeze = Math.min(pad.buttons[6]?.value ?? 0, pad.buttons[7]?.value ?? 0); }
      pulseV += -pulse * 0.028 * dt; pulseV *= Math.pow(0.86, dt); pulse += pulseV * dt;

      const heroOn = hr.bottom > -H * 0.6, fr = foot?.getBoundingClientRect(), footOn = !!fr && fr.top < H * 1.25;
      const E = ramp(p, 0.06, 0.6); open = footOn ? 0 : E;

      /* where the whole object is: hero or footer */
      let sx: number, sy: number, wpx: number, ex: number, rx: number, ry: number, rz: number;
      if (footOn && fr) {
        const f = clamp((H * 1.02 - (fr.top + fr.height / 2)) / (H * 0.62)); lastFoot += (f - lastFoot) * k;
        ex = Math.pow(1 - lastFoot, 1.5) * 2.7; sx = fr.left + fr.width / 2; sy = fr.top + fr.height / 2; wpx = fr.width; rx = 0.24; ry = -0.3 + (1 - lastFoot) * 1.5; rz = -0.09;
        if (lastFoot > 0.985 && !snapped) { snapped = true; pulseV -= 0.05; foot!.closest('.ft')?.classList.add('is-whole'); } else if (lastFoot < 0.6 && snapped) { snapped = false; foot!.closest('.ft')?.classList.remove('is-whole'); }
      } else {
        lastFoot = 0; ex = E; const lead = Math.max(0, H - hr.bottom);
        sx = W / 2; sy = H * mix(tall ? 0.49 : 0.475, 0.51, E) - lead * (small ? 0 : 1) - (1 - intro.v) * H * 0.75;
        wpx = mix(tall ? W * 0.9 : Math.min(W * 0.44, H * 0.74), tall ? W * 0.74 : Math.min(W * 0.42, H * 0.7), E);
        rx = mix(0.2, 0.16, E); ry = mix(-0.24, -0.72, ramp(p, 0, 0.55)) + ramp(p, 0.55, 1) * 0.34; rz = mix(-0.055, -0.04, E); ry += (1 - intro.v) * 2.6;
      }
      // over the Qyverix folder the whole object comes down, closes up, and leaves when the next folder covers it
      let wl = 0, wo = 0;
      if (all && allItem && !small && !footOn) {
        wl = ramp(allItem.getBoundingClientRect().top, H * 0.98, H * 0.16);
        if (wl > 0) {
          const r = all.getBoundingClientRect(), nt = allItem.nextElementSibling?.getBoundingClientRect().top ?? 1e9; wo = clamp(1 - (nt - H * 0.52) / (H * 0.42));
          sx = mix(sx, r.left + r.width / 2, ramp(wl, 0, 0.4)); sy = mix(sy, r.top + r.height / 2, wl) - wo * wo * H * 1.2; wpx = mix(wpx, r.width * 0.92, wl);
          ex = mix(ex, look.hold + look.burst, wl); rx = mix(rx, 0.26, wl); ry = mix(ry, -0.42 + look.burst * 0.9 + Math.sin(time * 0.5) * 0.08, wl); rz = mix(rz, -0.07, wl); open = wl > 0.5 ? ex : open;
        }
      }
      const whole = wl > 0 && wo < 1;
      ex = Math.max(-0.02, ex + Math.max(-0.05, pulse) + squeeze * 0.55);
      const bob = Math.sin(time * 1.1) * 0.035;
      e1.set(rx + spin.x + ptr.sy * 0.28, ry + spin.y + ptr.sx * 0.42, rz + Math.sin(time * 0.8) * 0.014); qA.setFromEuler(e1);
      const S = ((wpx / H) * WH) / 3.4; sc.setScalar(S); v.set(X(sx), Y(sy) + bob, 0); m.compose(v, qA, sc);
      stageRect = { x: sx, y: sy, w: wpx * 1.05, h: wpx * 0.72 };

      let any = false; near = ''; let best = small ? 34 : 30;
      // the shell letting go and clicking shut, for visitors who turned sound on
      if ((ex > 0.45) !== parted) { parted = ex > 0.45; play(parted ? 'part' : 'join'); }
      for (const u of rig.units) {
        const g = u.group, eu = (() => { const t = (ex * 1.22 - u.order) ; return ex > 1 ? ex : t <= 0 ? 0 : 1 - Math.pow(1 - clamp(t), 2.4); })();
        const h = (heat[u.id] = (heat[u.id] ?? 0) + ((hot === u.id ? 1 : 0) - (heat[u.id] ?? 0)) * 0.16 * dt);
        g.position.copy(u.centre).addScaledVector(u.out, eu).applyMatrix4(m);
        if (ex > 0.1) g.position.y += Math.sin(time * 0.9 + u.order * 40) * 0.03 * clamp(eu);
        qB.setFromEuler(e1.set(u.spin.x * eu, u.spin.y * eu + h * 0.5, u.spin.z * eu + (u.id === 'screws' ? eu * 9 : 0))); g.quaternion.copy(qA).multiply(qB); g.scale.setScalar(S * (1 + h * 0.13));
        let show = footOn || whole || (heroOn && intro.v > 0.01), docked0 = whole;

        // a craft can have several folders: serve the furthest one that has come into view
        const own = footOn ? [] : docks.filter((o) => o.id === u.id), d = own.findLast((o) => o.item.getBoundingClientRect().top < H * 0.98) ?? own[0];
        const from = d && own.find((o) => o.i === d.i - 1); // the folder just before used the same part: hop across instead of falling in again
        if (d) {
          const r = d.el.getBoundingClientRect(), cy = r.top + r.height / 2, land = (g.userData.land = ramp(d.item.getBoundingClientRect().top, H * 0.98, H * 0.16));
          if (land > 0) {
            docked0 = false;
            // falls out of the sky, tumbles, and settles on its folder; lifts off again when the next one slides over
            const nt = d.next ? d.next.getBoundingClientRect().top : 1e9, off = clamp(1 - (nt - r.bottom + r.height * 0.1) / (H * 0.34));
            const ds = (((r.width / H) * WH) / 2 / u.group.userData.radius) * 1.02;
            v.set(X(r.left + r.width / 2), Y(cy) + bob * 0.8, 0.6); g.position.y = Math.min(g.position.y, WH / 2 + 1.4);
            if (!heroOn && !whole) g.position.set(v.x * 0.5, WH / 2 + 1.4, 1.5);
            // slide over to the dock's column first, still above the screen, so nothing crosses the headline
            g.position.x = mix(g.position.x, v.x, ramp(land, 0, 0.1)); g.position.lerp(v, land); g.position.y += off * off * WH * 1.15; g.position.x += off * 0.5;
            const tum = (1 - land) * 3.4 + off * 2.4;
            e1.set(0.22 + ptr.sy * 0.5 + tum * 0.7, -0.42 + ptr.sx * 0.8 + Math.sin(time * 0.6 + u.order * 9) * 0.16 + tum, -0.12 + tum * 0.3); qB.setFromEuler(e1); g.quaternion.slerp(qB, land > 0.02 ? 1 : 0);
            g.scale.setScalar(mix(S, ds, land)); show = off < 1;
            if (from) {
              const f = from.el.getBoundingClientRect(), hop = Math.sin(Math.PI * land);
              v2.set(X(f.left + f.width / 2), Y(f.top + f.height / 2) + bob * 0.8, 0.6).lerp(v, land); g.position.set(v2.x + off * 0.5, v2.y + hop * 0.5 + off * off * WH * 1.15, 0.6 + hop);
              e1.set(0.22 + ptr.sy * 0.5 + off * 1.7, -0.42 + ptr.sx * 0.8 + land * Math.PI * 2 + off * 2.4, -0.12); g.quaternion.setFromEuler(e1);
              g.scale.setScalar(mix(((f.width / H) * WH) / 2 / u.group.userData.radius, ds, land)); g.userData.land = 1;
            }
          }
        }
        rig.ghost(u, docked0 && wl > 0.35 && !isSolid(u.id));
        if (g.userData.gather < 1) { const c = d && !footOn ? mix(1, g.userData.gather, g.userData.land ?? 0) : 1; for (const x of u.parts) x.obj.position.x = x.rest.x * c; }
        g.visible = show && Math.abs(g.position.y) < WH / 2 + 2.4 * g.scale.x; any ||= g.visible;
        for (const x of u.parts) for (const mt of x.mats) { mt.emissiveIntensity = (mt.userData.e ??= mt.emissive.getHex() === 0 ? 0 : mt.emissiveIntensity) + h * 0.35 + (x.name === 'light' && footOn && snapped ? 1.4 + Math.sin(time * 3) * 0.3 : 0); if (h > 0.01 && !mt.userData.lit) { mt.userData.lit = true; if (mt.emissive.getHex() === 0) mt.emissive.set('#2f6bff'); } }
      }

      // sticks look where you look; buttons take presses from pointer or pad
      const soft = clamp(1 - ex * 2);
      for (const [n, a] of [['stickL', 0], ['stickR', 2]] as const) {
        const o = part[n].obj, ax = pad ? pad.axes[a] : clamp(ptr.sx * 2.6, -1, 1), ay = pad ? pad.axes[a + 1] : clamp(ptr.sy * 2.6, -1, 1);
        o.rotation.y += (ax * 0.34 * soft - o.rotation.y) * 0.25 * dt; o.rotation.x += (ay * 0.34 * soft - o.rotation.x) * 0.25 * dt;
      }
      for (const n of ['btn0', 'btn1', 'btn2', 'btn3', 'dpad', 'bumperL', 'bumperR', 'stickL', 'stickR']) {
        const x = part[n], t = Math.max(press[n] ?? 0, held[n] ?? 0), dz = n.startsWith('bump') ? 0 : -0.055 * t, dy = n.startsWith('bump') ? -0.035 * t : 0;
        x.obj.position.z += (x.rest.z + dz - x.obj.position.z) * 0.4 * dt; x.obj.position.y += (x.rest.y + dy - x.obj.position.y) * 0.4 * dt;
        if (soft > 0.6 && any && !spin.drag && !small) { x.obj.getWorldPosition(v); const [ax, ay] = toScreen(v), dd = Math.hypot(ax - ptr.px, ay - ptr.py); if (dd < best) { best = dd; near = n; } }
      }
      if (pad && any) { if (pad.buttons[12]?.pressed || pad.buttons[13]?.pressed) part.dpad.obj.rotation.x = pad.buttons[12].pressed ? -0.12 : 0.12; else part.dpad.obj.rotation.x *= 0.7; if (pad.buttons[14]?.pressed || pad.buttons[15]?.pressed) part.dpad.obj.rotation.y = pad.buttons[14].pressed ? -0.12 : 0.12; else part.dpad.obj.rotation.y *= 0.7; }
      if (!spin.drag) { hitTest(); pin.classList.toggle('can-grab', over && !near && E < 0.5); pin.classList.toggle('can-press', over && !!near && E < 0.2); }

      // labels
      const lab = footOn ? 0 : ramp(p, 0.52, 0.64) * (1 - ramp(p, 0.95, 1));
      tagsEl.style.opacity = lab.toFixed(3); tagsEl.inert = lab < 0.5;
      if (lab > 0.01) for (const t of tags) {
        const g = rig.units.find((u) => u.id === t.id)!.group; let [ax, ay] = toScreen(g.position); const [dx, dy, l] = t.at, left = l === 1;
        ax += dx * wpx; ay += dy * wpx; ax = clamp(left ? ax - t.w + 5 : ax - 5, 10, W - t.w - 10); ay = clamp(ay - t.h / 2, 74, H - t.h - 14);
        t.el.style.transform = `translate(${ax.toFixed(1)}px, ${ay.toFixed(1)}px)`; t.el.style.flexDirection = left ? 'row-reverse' : 'row'; t.el.classList.toggle('is-hot', hot === t.id);
      }
      if (any) { renderer.render(scene, cam); drawn = true; } else if (drawn) { renderer.clear(); drawn = false; }
    };
    let drawn = false;
    const loop = (t: number, dt: number) => { if (!document.hidden) frame(t, dt); };
    if (all && !small) { rig.ghost(rig.units[0], true); renderer.compile(scene, cam); rig.ghost(rig.units[0], false); }
    renderer.compile(scene, cam); frame(0, 16);
    canvas.classList.add('is-live'); html.classList.add('rig-live'); settle();
    gsap.ticker.remove(still); gsap.ticker.add(loop);
    dispose = () => { gsap.ticker.remove(loop); removeEventListener('resize', size); renderer.dispose(); renderer.forceContextLoss(); };
  })().catch(() => settle());

  const still = () => type(heroP());
  gsap.ticker.add(still); cleanup(() => gsap.ticker.remove(still));
});
