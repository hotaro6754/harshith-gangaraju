// EARTH-6754 print shader. Every image the universe shows goes through this "press":
// halftone dots in the shadows, cyan/magenta plates printed slightly off-register,
// a spider-sense ripple around the cursor, and a rift (slice + channel split) between images.
// GSAP writes `state` (time and scroll); Motion writes the pointer. This module only renders.
import * as THREE from 'three';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tA, tB;
uniform vec2 uRes, uSizeA, uSizeB, uFocus, uMouse;
uniform float uMix, uRift, uSplit, uDots, uTime, uSense, uDir, uAltB, uRag, uTear;
float hash(float n){ return fract(sin(n)*43758.5453); }
vec2 cover(vec2 uv, vec2 img){
  float rs = uRes.x/uRes.y, ri = img.x/img.y;
  vec2 s = rs > ri ? vec2(1., ri/rs) : vec2(rs/ri, 1.);
  return (uv - .5) * s + mix(vec2(.5), uFocus, 1. - s) ;
}
vec3 samp(sampler2D t, vec2 uv, vec2 sz, float split){
  vec2 c = cover(uv, sz);
  vec2 o = vec2(split / uRes.x, split * .35 / uRes.y);
  float r = texture2D(t, c + o).r, g = texture2D(t, c).g, b = texture2D(t, c - o).b;
  return vec3(r, g, b);
}
void main(){
  vec2 uv = vUv;
  // spider-sense: a ring of distortion around the cursor
  vec2 m = uMouse; vec2 d = uv - m; d.x *= uRes.x/uRes.y; float dist = length(d);
  float ring = sin(dist * 46. - uTime * 7.) * exp(-dist * 7.) * uSense;
  uv += normalize(d + 1e-5) * ring * .006;
  // rift: horizontal slices jump sideways
  float slice = floor(uv.y * 34. + floor(uTime * 18.));
  uv.x += (hash(slice) - .5) * .14 * uRift * step(.55, hash(slice + 7.));
  float split = uSplit + uRift * 26.;
  // comic wipe between A and B along a diagonal with a ragged edge
  float edge = (uv.x * .62 + (1. - uv.y) * .38) * (uDir > 0. ? 1. : -1.) + (uDir > 0. ? 0. : 1.);
  float rag = (hash(floor(uv.y * 60.)) - .5) * .05 * uRag;
  float k = smoothstep(uMix - .02, uMix + .02, edge + rag);
  vec3 cb = samp(tB, uv, uSizeB, split);
  if (uAltB > .5) {
    // another dimension: the same frame pulled as a two-ink blueprint (deep blue plate, paper dots in the light)
    float lb = dot(cb, vec3(.299, .587, .114));
    vec2 q = gl_FragCoord.xy / (uDots * 1.4); q = mat2(.866, -.5, .5, .866) * q;
    float rb = sqrt(clamp(lb * 1.3, 0., 1.)) * .62;
    float db = 1. - smoothstep(rb - .07, rb + .03, length(fract(q) - .5));
    vec3 plate = mix(vec3(.02, .05, .22), vec3(.12, .31, 1.), smoothstep(.05, .6, lb));
    cb = mix(plate, vec3(.953, .925, .867), db * smoothstep(.25, .8, lb));
  }
  vec3 col = mix(cb, samp(tA, uv, uSizeA, split), k);
  // halftone: dots grow in the shadows, on a 45-degree screen
  float lum = dot(col, vec3(.299, .587, .114));
  vec2 p = gl_FragCoord.xy / uDots; p = mat2(.7071, -.7071, .7071, .7071) * p;
  vec2 cell = fract(p) - .5;
  float rad = sqrt(clamp(1. - lum, 0., 1.)) * .62;
  float dot_ = 1. - smoothstep(rad - .08, rad + .04, length(cell));
  col *= 1. - dot_ * .38 * smoothstep(.75, .25, lum);
  // ink edge where the wipe passes
  float seam = smoothstep(.0, .012, abs(edge + rag - uMix));
  col = mix(vec3(.043, .039, .047), col, mix(1., seam, step(.001, uMix) * step(uMix, .999)));
  // web tear: a ragged web-shaped hole around the pointer opens onto plate B, strands span the hole
  if (uTear > .5) {
    vec2 dv = (vUv - uMouse) * uRes;
    float ld = length(dv);
    float ang = atan(dv.y, dv.x) + 3.14159265;
    float N = 9.;
    float sg = ang / 6.2831853 * N;
    float si = floor(sg), sf = fract(sg);
    float r0 = .72 + .28 * hash(si + 3.), r1 = .72 + .28 * hash(mod(si + 1., N) + 3.);
    float edge = uTear * mix(r0, r1, sf) * (1. - .16 * sin(sf * 3.14159265));
    edge += (hash(floor(ang * 40.)) - .5) * uTear * .05;
    float inside = 1. - smoothstep(edge - 1., edge + 1., ld);
    col = mix(col, cb, inside);
    // spokes and two rings of thread, only inside the hole
    float spoke = 1. - smoothstep(.6, 1.6, abs(sf - .0) * (6.2831853 / N) * ld);
    float spoke2 = 1. - smoothstep(.6, 1.6, abs(1. - sf) * (6.2831853 / N) * ld);
    float ring = 0.;
    for (int k = 1; k <= 2; k++) { float rr = edge * (float(k) * .36) * (1. - .14 * sin(sf * 3.14159265)); ring = max(ring, 1. - smoothstep(.5, 1.5, abs(ld - rr))); }
    float thread = max(max(spoke, spoke2), ring) * inside;
    col = mix(col, vec3(.953, .925, .867), thread * .85);
    // torn ink rim
    float rim = (1. - smoothstep(1.5, 4., abs(ld - edge)));
    col = mix(col, vec3(.043, .039, .047), rim);
  }
  // paper grain + gentle vignette
  float g = hash(gl_FragCoord.x * 12.9898 + gl_FragCoord.y * 78.233 + floor(uTime * 24.)) - .5;
  col += g * .045;
  vec2 v = vUv * (1. - vUv); col *= mix(.78, 1., pow(v.x * v.y * 16., .25));
  gl_FragColor = vec4(col, 1.);
}`;

export interface PrintState { mix: number; rift: number; split: number; dots: number; sense: number; mouse: { x: number; y: number }; dir: number; tear: number }

export function createPrint(canvas: HTMLCanvasElement, images: string[], { focus = [0.5, 0.5] as [number, number], dots = 6, altB = false, rag = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const cam = new THREE.Camera();
  const loader = new THREE.TextureLoader();
  const texs = images.map((src) => {
    const t = loader.load(src, (tt) => { const im = tt.image as HTMLImageElement; sizes[images.indexOf(src)].set(im.naturalWidth, im.naturalHeight); });
    t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    return t;
  });
  const sizes = images.map(() => new THREE.Vector2(16, 9));
  const u = {
    tA: { value: texs[0] }, tB: { value: texs[Math.min(1, texs.length - 1)] },
    uSizeA: { value: sizes[0] }, uSizeB: { value: sizes[Math.min(1, sizes.length - 1)] },
    uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: new THREE.Vector2(focus[0], 1 - focus[1]) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMix: { value: 0 }, uRift: { value: 0 }, uSplit: { value: 2.5 },
    uDots: { value: dots }, uTime: { value: 0 }, uSense: { value: 0 }, uDir: { value: 1 }, uAltB: { value: altB ? 1 : 0 }, uRag: { value: rag }, uTear: { value: 0 },
  };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS })));
  const state: PrintState = { mix: 0, rift: 0, split: 2.5, dots, sense: 0, mouse: { x: 0.5, y: 0.5 }, dir: 1, tear: 0 };
  let a = 0, b = 1;
  const setPair = (i: number, j: number) => {
    if (i === a && j === b) return;
    a = i; b = j;
    u.tA.value = texs[i]; u.uSizeA.value = sizes[i];
    u.tB.value = texs[j]; u.uSizeB.value = sizes[j];
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    u.uRes.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    u.uDots.value = state.dots * renderer.getPixelRatio();
  };
  resize();
  addEventListener('resize', resize);
  let raf = 0, visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop);
    if (!visible) return;
    u.uTime.value = t / 1000;
    u.uMix.value = state.mix; u.uRift.value = state.rift; u.uSplit.value = state.split;
    u.uSense.value = state.sense; u.uMouse.value.set(state.mouse.x, state.mouse.y); u.uDir.value = state.dir; u.uTear.value = state.tear * renderer.getPixelRatio();
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return {
    state, setPair,
    dispose() { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', resize); texs.forEach((t) => t.dispose()); renderer.dispose(); },
  };
}
