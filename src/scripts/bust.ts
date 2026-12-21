// Hero bust: one render of the character, given depth by a hand-built depth map.
// The shader shifts each pixel by its depth toward the cursor (parallax) and relights it
// from a light that follows the cursor, so the bust seems to turn and catch the light.
import * as THREE from 'three';
import { gsap, ScrollTrigger, onPage, reduced, touch } from './core';

const vert = /* glsl */ `
  varying vec2 vUv;
  uniform float breathe;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.y *= 1.0 + breathe * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const frag = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D map;
  uniform sampler2D depth;
  uniform vec2 ptr;
  uniform vec2 light;
  uniform float reveal;
  uniform float px;
  void main() {
    float d0 = texture2D(depth, vUv).r;
    vec2 uv = vUv - ptr * (d0 - 0.3) * 0.03;
    vec4 c = texture2D(map, uv);
    float d = texture2D(depth, uv).r;
    float dx = texture2D(depth, uv + vec2(px, 0.0)).r - texture2D(depth, uv - vec2(px, 0.0)).r;
    float dy = texture2D(depth, uv + vec2(0.0, px)).r - texture2D(depth, uv - vec2(0.0, px)).r;
    vec3 n = normalize(vec3(-dx * 7.0, -dy * 7.0, 1.0));
    vec3 l = normalize(vec3(light, 0.9));
    float lambert = dot(n, l);
    c.rgb *= 0.9 + 0.18 * lambert;
    float rim = pow(1.0 - n.z, 2.0) * max(dot(n.xy, light), 0.0);
    c.rgb += vec3(0.85, 0.92, 1.0) * rim * 0.07 * smoothstep(0.2, 0.45, d);
    // rises out of the floor on arrival; the base melts into the floor band
    float a = c.a * smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(reveal * 1.1 - 0.1, reveal * 1.1, vUv.y));
    gl_FragColor = vec4(c.rgb, a);
    #include <colorspace_fragment>
  }`;

onPage(({ cleanup }) => {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const canvas = hero?.querySelector<HTMLCanvasElement>('[data-bust]');
  if (!hero || !canvas) return;
  const rm = reduced();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: false });
  } catch {
    return; // the <img> fallback stays visible
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-0.5, 0.5, 1, 0, -1, 1);

  const tl = new THREE.TextureLoader();
  const map = tl.load('/avatar/hg.webp?v=2', () => { hero.classList.add('is-gl'); draw(); });
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const depth = tl.load('/avatar/hg-depth.webp?v=2', () => draw());
  const uni = {
    map: { value: map }, depth: { value: depth },
    ptr: { value: new THREE.Vector2() }, light: { value: new THREE.Vector2(-0.4, 0.5) },
    reveal: { value: rm ? 1 : 0 }, breathe: { value: 0 }, px: { value: 1 / 512 },
  };
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0); // origin at the base, so breathing grows upward
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: vert, fragmentShader: frag, transparent: true }));
  scene.add(mesh);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    const a = w / h;
    camera.left = -a / 2; camera.right = a / 2; camera.top = 1; camera.bottom = 0;
    camera.updateProjectionMatrix();
    draw();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const coarse = touch();
  function draw() {
    renderer.render(scene, camera);
  }
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(hero);
  const tick = (time: number) => {
    if (!visible) return;
    if (coarse && !rm) { ptr.x = Math.sin(time * 0.35) * 0.45; ptr.y = Math.sin(time * 0.23) * 0.25; }
    ptr.sx += (ptr.x - ptr.sx) * 0.06;
    ptr.sy += (ptr.y - ptr.sy) * 0.06;
    uni.ptr.value.set(ptr.sx, -ptr.sy);
    uni.light.value.set(-0.35 + ptr.sx * 0.9, 0.45 - ptr.sy * 0.7);
    if (!rm) uni.breathe.value = Math.sin(time * 1.3) * 0.004;
    hero.style.setProperty('--mx', `${50 + ptr.sx * 22}%`);
    hero.style.setProperty('--my', `${36 + ptr.sy * 16}%`);
    draw();
  };
  gsap.ticker.add(tick);
  const onMove = (e: PointerEvent) => { ptr.x = (e.clientX / innerWidth - 0.5) * 2; ptr.y = (e.clientY / innerHeight - 0.5) * 2; };
  if (!coarse && !rm) addEventListener('pointermove', onMove);
  cleanup(() => {
    gsap.ticker.remove(tick);
    removeEventListener('pointermove', onMove);
    ro.disconnect();
    io.disconnect();
    geo.dispose();
    renderer.dispose();
  });
  if (rm) return;

  /* ---------- arrival ---------- */
  const chars = hero.querySelectorAll('.hero__name .ch');
  gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.1 })
    .from(chars, { yPercent: 110, duration: 1.4, stagger: 0.03 }, 0)
    .to(uni.reveal, { value: 1, duration: 2.2, ease: 'power3.inOut' }, 0.15)
    .from(canvas, { scale: 0.96, transformOrigin: '50% 100%', duration: 2.4 }, 0.15)
    .from(hero.querySelectorAll('[data-in]'), { y: 16, opacity: 0, duration: 1.1, stagger: 0.08 }, 0.9)
    .from(hero.querySelectorAll('.card'), { y: 30, opacity: 0, duration: 1.1, stagger: 0.05 }, 1.1);

  /* ---------- leaving: the name lifts, the bust settles back ---------- */
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } })
    .to(hero.querySelector('.hero__name'), { yPercent: -40, ease: 'none' }, 0)
    .to(canvas, { yPercent: 8, scale: 0.94, transformOrigin: '50% 100%', ease: 'none' }, 0);
  cleanup(() => ScrollTrigger.getAll().forEach((s) => s.trigger === hero && s.kill()));
});
