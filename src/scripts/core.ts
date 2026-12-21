// Core motion runtime: one Lenis, one GSAP, one ScrollTrigger, shared by every route.
// Ownership: GSAP = timelines, scroll, scenes, page transitions. Motion = component interaction.
// Lenis = scroll smoothing only, driven by GSAP's ticker so the two never disagree.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { CustomEase } from 'gsap/CustomEase';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin, CustomEase, ScrambleTextPlugin);
CustomEase.create('thwip', 'M0,0 C0.12,0.9 0.25,1.04 0.5,1.02 0.75,1 1,1 1,1');
CustomEase.create('swing', 'M0,0 C0.4,0 0.25,1.12 0.62,1.04 0.82,1 1,1 1,1');

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const touch = () => matchMedia('(hover: none), (pointer: coarse)').matches;

declare global { interface Window { __lenis?: Lenis; } }

export function lenis(): Lenis | undefined {
  if (reduced()) return undefined;
  if (!window.__lenis) {
    const l = new Lenis({ duration: 1.05, easing: (t) => 1 - Math.pow(1 - t, 3.2), touchMultiplier: 1.1, wheelMultiplier: 0.95 });
    l.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => l.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = l;
  }
  return window.__lenis;
}

/**
 * Run page code on every route load inside a gsap.context; everything it creates
 * (tweens, ScrollTriggers, SplitTexts) is reverted before the next page swaps in.
 */
export function onPage(fn: (api: { cleanup: (f: () => void) => void }) => void) {
  let ctx: gsap.Context | null = null;
  let extra: Array<() => void> = [];
  document.addEventListener('astro:page-load', () => {
    ctx = gsap.context(() => fn({ cleanup: (f) => extra.push(f) }));
    requestAnimationFrame(() => ScrollTrigger.refresh());
  });
  document.addEventListener('astro:before-swap', () => {
    extra.forEach((f) => f());
    extra = [];
    ctx?.revert();
    ctx = null;
  });
}

export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin };
