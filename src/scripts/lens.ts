// Back-cover wipe: on hover a cover's hidden back plate wipes up on a clean diagonal.
// Motion springs the wipe; CSS reads it from --w (0 = hidden, 1 = full).
import { animate } from 'motion';
import { play } from './sound';
import { touch } from './core';

// Gentle lift: no spin, the cover keeps its tilt and rises a few pixels.
export function coverHover(el: HTMLElement) {
  const off = backWipe(el);
  const up = () => animate(el, { y: -10 }, { type: 'spring', stiffness: 140, damping: 20 });
  const down = () => animate(el, { y: 0 }, { type: 'spring', stiffness: 140, damping: 22 });
  el.addEventListener('pointerenter', up);
  el.addEventListener('pointerleave', down);
  return () => { off(); el.removeEventListener('pointerenter', up); el.removeEventListener('pointerleave', down); };
}

export function backWipe(el: HTMLElement) {
  if (touch()) return () => {};
  const w = { v: 0 };
  let ctl: ReturnType<typeof animate> | null = null;
  const to = (v: number) => {
    ctl?.stop();
    ctl = animate(w, { v }, { type: 'spring', stiffness: v ? 90 : 160, damping: v ? 20 : 26, onUpdate: () => el.style.setProperty('--w', w.v.toFixed(3)) });
  };
  const enter = () => { to(1); play('tick'); };
  const leave = () => to(0);
  el.addEventListener('pointerenter', enter);
  el.addEventListener('pointerleave', leave);
  el.addEventListener('focus', enter);
  el.addEventListener('blur', leave);
  return () => { ctl?.stop(); el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave); el.removeEventListener('focus', enter); el.removeEventListener('blur', leave); };
}
