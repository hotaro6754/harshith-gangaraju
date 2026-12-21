// Hero: a clay desk floating in the sky. The monitor's screen is a real HTML page (name, line,
// the work as a dock), mapped onto the 3D screen with a perspective transform every frame.
// Scroll pushes the camera into the monitor until the screen becomes the viewport: you step inside.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { gsap, onPage, reduced, touch } from './core';

const C = { cream: 0xf4ede2, cream2: 0xebe2d3, desk: 0xefe6d8, plate: 0xf8f3ea, ink: 0x2b2e36, blue: 0x2f6bff, cloud: 0xffffff };
const clay = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, ...o });
const shade = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material) => shade(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat));

function screenMaterial(tex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0);
      #include <colorspace_fragment>
      }`,
  });
}

/** Scale a loaded model so its height is `h`, sit it on y=0, centred on x/z. */
function fit(obj: THREE.Object3D, h: number) {
  const g = new THREE.Group();
  g.add(obj);
  const b = new THREE.Box3().setFromObject(obj);
  obj.scale.multiplyScalar(h / (b.max.y - b.min.y));
  b.setFromObject(obj);
  obj.position.x -= (b.min.x + b.max.x) / 2;
  obj.position.z -= (b.min.z + b.max.z) / 2;
  obj.position.y -= b.min.y;
  return g;
}

/** Re-skin a scanned model as clay, keeping its normal map for surface detail. */
function clayify(obj: THREE.Object3D, color: number, keep?: (m: THREE.Mesh) => boolean) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || keep?.(m)) return;
    const src = m.material as THREE.MeshStandardMaterial;
    m.material = clay(color, { normalMap: src.normalMap ?? null, normalScale: new THREE.Vector2(0.6, 0.6) });
  });
  return shade(obj);
}

function cloud(seed: number) {
  const g = new THREE.Group();
  const mat = clay(C.cloud, { roughness: 1 });
  const geo = new THREE.IcosahedronGeometry(1, 4);
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const n = 5 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat);
    const s = 0.18 + rnd() * 0.22;
    m.scale.set(s * 1.2, s, s);
    m.position.set((i - n / 2) * 0.2 + rnd() * 0.08, Math.sin((i / (n - 1)) * Math.PI) * 0.12 + rnd() * 0.05, (rnd() - 0.5) * 0.15);
    g.add(m);
  }
  return g;
}

/* ---------- 2D homography: CSS matrix3d that maps a w×h box onto any quad ---------- */
type M3 = number[];
const adj = (m: M3): M3 => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];
const mm = (a: M3, b: M3): M3 => {
  const c: M3 = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3 * i + k] * b[3 * k + j]; c[3 * i + j] = s; }
  return c;
};
const mv = (m: M3, v: number[]) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const basis = (p: number[]) => { const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1]; const v = mv(adj(m), [p[6], p[7], 1]); return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };
function quadMatrix(w: number, h: number, q: number[]) {
  const t = mm(basis(q), adj(basis([0, 0, w, 0, 0, h, w, h])));
  for (let i = 0; i < 9; i++) t[i] /= t[8];
  return `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
}

onPage(({ cleanup }) => {
  const root = document.querySelector<HTMLElement>('[data-story]');
  const canvas = root?.querySelector<HTMLCanvasElement>('[data-desk]');
  const scr = root?.querySelector<HTMLElement>('[data-scr]');
  if (!root || !canvas || !scr) return;
  const rm = reduced();
  const mobile = innerWidth < 760;

  /* ---------- renderer, scene, light ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.02, 60);

  scene.add(new THREE.HemisphereLight(0xd7e6ff, 0xf3e6d2, 1.9));
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.7);
  sun.position.set(2.6, 4.2, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd3ff, 0.6);
  fill.position.set(-3, 2, -1);
  scene.add(fill);

  /* ---------- the island ---------- */
  const world = new THREE.Group();
  scene.add(world);
  const plate = shade(new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.08, 0.1, 96), clay(C.plate)));
  plate.position.y = -0.05;
  world.add(plate);
  const under = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.9, 96), clay(0xe2eaf6));
  under.rotation.x = Math.PI;
  under.position.y = -0.55;
  world.add(under);

  // desk
  const desk = new THREE.Group();
  world.add(desk);
  const deskMat = clay(C.desk);
  const top = rbox(1.5, 0.045, 0.7, 0.014, deskMat);
  top.position.y = 0.735;
  desk.add(top);
  for (const x of [-0.69, 0.69]) {
    const leg = rbox(0.04, 0.72, 0.6, 0.012, deskMat);
    leg.position.set(x, 0.36, 0);
    desk.add(leg);
  }
  const drawers = rbox(0.38, 0.5, 0.56, 0.014, clay(C.cream2));
  drawers.position.set(0.44, 0.45, 0);
  desk.add(drawers);
  for (const y of [0.33, 0.57]) {
    const pull = rbox(0.12, 0.012, 0.012, 0.005, clay(C.ink));
    pull.position.set(0.44, y, 0.285);
    desk.add(pull);
  }

  // monitor: the screen is the HTML page laid over this rectangle
  const SW = 0.64, SH = 0.4;
  const monitor = new THREE.Group();
  monitor.position.set(0, 0.76, -0.16);
  desk.add(monitor);
  const bezel = rbox(SW + 0.03, SH + 0.03, 0.028, 0.01, clay(C.cream));
  bezel.position.y = 0.4;
  monitor.add(bezel);
  const back = rbox(SW * 0.5, SH * 0.5, 0.05, 0.02, clay(C.cream2));
  back.position.set(0, 0.4, -0.03);
  monitor.add(back);
  const neck = rbox(0.05, 0.22, 0.03, 0.01, clay(C.cream2));
  neck.position.set(0, 0.13, -0.05);
  monitor.add(neck);
  const foot = rbox(0.22, 0.014, 0.15, 0.007, clay(C.cream2));
  foot.position.set(0, 0.007, -0.03);
  monitor.add(foot);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ color: 0xdfe9f8 }));
  screen.position.set(0, 0.4, 0.0145);
  monitor.add(screen);

  // keyboard, mouse
  const kb = new THREE.Group();
  kb.position.set(-0.02, 0.758, 0.12);
  desk.add(kb);
  kb.add(rbox(0.44, 0.018, 0.14, 0.006, clay(C.cream2)));
  const cols = 15, rows = 5;
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.023, 0.01, 0.022, 2, 0.004), clay(C.cream), cols * rows);
  keys.castShadow = true;
  const mtx = new THREE.Matrix4();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { mtx.setPosition(-0.19 + c * 0.0271, 0.013, -0.052 + r * 0.026); keys.setMatrixAt(r * cols + c, mtx); }
  kb.add(keys);
  const mouse = shade(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), clay(C.cream)));
  mouse.scale.set(0.03, 0.016, 0.05);
  mouse.position.set(0.3, 0.758, 0.14);
  desk.add(mouse);

  // controller: the games
  const pad = new THREE.Group();
  const padMat = clay(C.blue, { roughness: 0.55 });
  pad.add(rbox(0.13, 0.026, 0.06, 0.013, padMat));
  for (const s of [-1, 1]) {
    const grip = shade(new THREE.Mesh(new THREE.SphereGeometry(0.034, 24, 16), padMat));
    grip.scale.set(1, 0.6, 1.25);
    grip.position.set(s * 0.055, -0.002, 0.022);
    pad.add(grip);
    const stick = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 20), clay(C.ink)));
    stick.position.set(s * 0.028, 0.017, 0.012);
    pad.add(stick);
  }
  for (let i = 0; i < 4; i++) {
    const b = shade(new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 8), clay(C.cream)));
    b.position.set(0.05 + [0, 0.011, 0, -0.011][i], 0.014, -0.004 + [-0.011, 0, 0.011, 0][i]);
    pad.add(b);
  }
  pad.position.set(-0.47, 0.775, 0.17);
  pad.rotation.y = 0.5;
  desk.add(pad);

  // phone on a stand
  const phone = new THREE.Group();
  phone.position.set(0.46, 0.758, -0.02);
  phone.rotation.y = -0.45;
  desk.add(phone);
  phone.add(rbox(0.07, 0.012, 0.07, 0.005, clay(C.cream2)));
  const handset = new THREE.Group();
  handset.position.set(0, 0.085, -0.01);
  handset.rotation.x = -0.22;
  phone.add(handset);
  handset.add(rbox(0.074, 0.152, 0.008, 0.008, clay(C.ink, { roughness: 0.5 })));
  const tl = new THREE.TextureLoader();
  const tex = (src: string) => { const t = tl.load(src, () => draw()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.142), screenMaterial(tex('/work/phone/toni.webp')));
  phoneScreen.position.z = 0.0042;
  handset.add(phoneScreen);

  /* ---------- scanned props (Poly Haven, CC0) ---------- */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const props: Array<[string, number, (g: THREE.Group) => void, number?]> = [
    ['classic_laptop', 0.27, (g) => { g.position.set(-0.5, 0.758, -0.08); g.rotation.y = 0.55; }],
    ['desk_lamp_arm_01', 0.55, (g) => { g.position.set(0.62, 0.758, -0.22); g.rotation.y = -2.3; }],
    ['potted_plant_04', 0.22, (g) => { g.position.set(-0.64, 0.758, -0.25); }, 0xdfe8d6],
    ['portable_cassette_player', 0.1, (g) => { g.position.set(0.25, 0.758, -0.2); g.rotation.y = -0.3; }],
    ['ceramic_pot', 0.075, (g) => { g.position.set(0.3, 0.758, 0.01); }],
  ];
  props.forEach(([name, h, place, tint]) => {
    loader.load(`/scene/${name}.glb`, (gltf) => {
      const obj = gltf.scene;
      let lcd: THREE.Mesh | null = null;
      obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && /screen/i.test((m.material as THREE.Material).name)) lcd = m; });
      const isLight = (m: THREE.Mesh) => /light/i.test((m.material as THREE.Material).name);
      clayify(obj, tint ?? C.cream, (m) => m === lcd || isLight(m));
      obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && isLight(m)) m.material = new THREE.MeshBasicMaterial({ color: 0xfff1cf }); });
      if (lcd) {
        // planar UVs so a full capture lands on the laptop's screen
        const ls = lcd as THREE.Mesh;
        const p = ls.geometry.attributes.position as THREE.BufferAttribute;
        ls.geometry.computeBoundingBox();
        const bb = ls.geometry.boundingBox!;
        const uv = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x); uv[i * 2 + 1] = (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y); }
        ls.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        ls.material = screenMaterial(tex('/work/live/os-s.webp'));
      }
      const g = fit(obj, h);
      place(g);
      desk.add(g);
      draw();
    });
  });

  // clouds
  const clouds: THREE.Group[] = [];
  const spots: Array<[number, number, number, number]> = [
    [-2.6, -0.7, -1.6, 1.2], [2.4, -0.9, -2.2, 1.1], [-1.5, -1.5, 0.9, 0.9], [1.6, -1.6, 0.6, 1.0],
    [0.2, -1.9, -2.6, 1.5], [-4.2, 1.0, -5.5, 1.3], [4.6, 1.6, -6, 1.4], [1.2, 2.4, -7, 1.6], [-1.8, 2.8, -6.5, 1.0],
  ];
  spots.forEach(([x, y, z, s], i) => { const c = cloud(i + 3); c.position.set(x, y, z); c.scale.setScalar(s); scene.add(c); clouds.push(c); });

  /* ---------- camera rig ---------- */
  const shot = (px: number, py: number, pz: number, tx: number, ty: number, tz: number) => ({ px, py, pz, tx, ty, tz });
  const st = { px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0, float: 1, rise: rm ? 0 : -0.35, p: 0 };
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const look = new THREE.Vector3();
  const sc = new THREE.Vector3();
  let W = 1, H = 1, EW = 1, EH = 1;

  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    // the page on the screen is sized to cover the viewport at the screen's aspect; its safe box is the viewport
    EW = Math.max(W, H * (SW / SH)); EH = EW / (SW / SH);
    scr.style.width = `${EW}px`;
    scr.style.height = `${EH}px`;
    scr.style.setProperty('--safe-w', `${W}px`);
    scr.style.setProperty('--safe-h', `${H}px`);
  };
  resize();

  const screenCentre = () => { st.rise = 0; world.position.y = 0; world.updateMatrixWorld(true); return screen.getWorldPosition(sc).clone(); };
  // hero: a three-quarter view where the monitor reads first; inside: the screen exactly covers the viewport
  function shots() {
    const s = screenCentre();
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), th = tv * camera.aspect;
    const inside = Math.min(SW / (2 * th), SH / (2 * tv)) * 0.995;
    const portrait = camera.aspect < 1;
    const pd = (SW + 0.12) / (2 * th * 0.92); // portrait: the whole monitor fits the width
    const hero = portrait
      ? shot(s.x + pd * 0.22, s.y + pd * 0.16, s.z + pd, s.x, s.y - 0.14, s.z)
      : shot(s.x + 0.95, s.y + 0.42, s.z + 1.75, s.x + 0.06, s.y - 0.06, s.z);
    return { hero, inside: shot(s.x, s.y, s.z + inside, s.x, s.y, s.z) };
  }

  const corners = [new THREE.Vector3(-SW / 2, SH / 2, 0), new THREE.Vector3(SW / 2, SH / 2, 0), new THREE.Vector3(-SW / 2, -SH / 2, 0), new THREE.Vector3(SW / 2, -SH / 2, 0)];
  const v = new THREE.Vector3();
  const q: number[] = new Array(8);
  function draw() {
    const t = performance.now() / 1000;
    ptr.sx += (ptr.x - ptr.sx) * 0.05;
    ptr.sy += (ptr.y - ptr.sy) * 0.05;
    const free = 1 - st.p; // the closer we get, the stiller the world
    world.position.y = st.rise + Math.sin(t * 0.8) * 0.014 * st.float * free;
    world.rotation.y = Math.sin(t * 0.25) * 0.018 * st.float * free;
    clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.1 + i) * 0.0006; });

    camera.position.set(st.px + ptr.sx * 0.1 * free, st.py - ptr.sy * 0.06 * free, st.pz);
    look.set(st.tx, st.ty, st.tz);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    world.updateMatrixWorld(true);

    for (let i = 0; i < 4; i++) {
      v.copy(corners[i]).applyMatrix4(screen.matrixWorld).project(camera);
      q[i * 2] = ((v.x + 1) / 2) * W;
      q[i * 2 + 1] = ((1 - v.y) / 2) * H;
    }
    scr.style.transform = quadMatrix(EW, EH, q);
    renderer.render(scene, camera);
  }

  /* ---------- loop ---------- */
  let visible = true;
  const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
  io.observe(root);
  const tick = () => { if (visible) draw(); };
  gsap.ticker.add(tick);
  const onMove = (e: PointerEvent) => { ptr.x = e.clientX / innerWidth - 0.5; ptr.y = e.clientY / innerHeight - 0.5; };
  if (!touch() && !rm) addEventListener('pointermove', onMove);
  const onResize = () => { resize(); build(); };
  addEventListener('resize', onResize);
  cleanup(() => {
    gsap.ticker.remove(tick);
    io.disconnect();
    removeEventListener('pointermove', onMove);
    removeEventListener('resize', onResize);
    renderer.dispose();
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
  });

  /* ---------- scroll: step inside ---------- */
  let story: gsap.core.Timeline | null = null;
  function build() {
    story?.scrollTrigger?.kill();
    story?.kill();
    const rise = st.rise;
    const { hero, inside } = shots();
    st.rise = rise;
    Object.assign(st, hero);
    if (rm) { root.classList.add('is-inside'); Object.assign(st, inside, { p: 1 }); draw(); return; }
    story = gsap.timeline({
      scrollTrigger: {
        trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.7,
        onUpdate: (s) => root.classList.toggle('is-inside', s.progress > 0.97),
      },
    })
      .to(st, { ...inside, p: 1, duration: 1, ease: 'power2.inOut' }, 0)
      .to(root.querySelector('[data-outside]'), { opacity: 0, y: 20, duration: 0.25, ease: 'power1.in' }, 0)
      .to(scr, { '--bezel': 0, duration: 0.25, ease: 'none' }, 0.75);
  }
  build();

  // arrival: the desk settles in from below
  gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' });
  if (!rm) gsap.to(st, { rise: 0, duration: 2, ease: 'expo.out' });
  draw();
});
