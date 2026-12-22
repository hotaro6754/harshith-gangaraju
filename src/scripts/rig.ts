// The controller: one GLB of named parts, lit like a product shot in open sky.
// This file knows how the object looks and how it comes apart; journey.ts decides when.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type V3 = [number, number, number];
export interface Part { name: string; obj: THREE.Object3D; rest: THREE.Vector3; mats: THREE.MeshPhysicalMaterial[]; meshes: THREE.Mesh[] }
export interface Unit { id: string; parts: Part[]; out: THREE.Vector3; spin: THREE.Euler; centre: THREE.Vector3; order: number; group: THREE.Group }

// what each unit is made of, where it goes when the thing is apart (wide and tall screens), and when it leaves
const UNITS: { id: string; parts: string[]; out: V3; tall: V3; spin: V3; order: number }[] = [
  { id: 'back', parts: ['shellB', 'gripL', 'gripR'], out: [0, 0.05, -1.5], tall: [0, 0, -1.6], spin: [0, 0, 0], order: 0.1 },
  { id: 'screws', parts: ['screw0', 'screw1', 'screw2', 'screw3'], out: [0, 0.1, -2.5], tall: [0, 0, -2.4], spin: [0, 0, 0], order: 0 },
  { id: 'motors', parts: ['motorL', 'motorR'], out: [0, -0.62, -0.35], tall: [0, -0.9, -0.3], spin: [0.5, 0, 0], order: 0.22 },
  { id: 'battery', parts: ['battery'], out: [0, -1.12, -0.5], tall: [0, -1.5, -0.4], spin: [0.35, 0.5, 0.1], order: 0.22 },
  { id: 'engineering', parts: ['board', 'chips', 'gold'], out: [0, -0.1, -0.35], tall: [0, -0.1, -0.35], spin: [0, 0, 0], order: 0.18 },
  { id: 'pads', parts: ['pads'], out: [0, 0.02, 0.3], tall: [0, 0, 0.3], spin: [0, 0, 0], order: 0.14 },
  { id: 'product', parts: ['shellF', 'light', 'ringR'], out: [0, 0.18, 1.05], tall: [0, 0.2, 1.0], spin: [0, 0, 0], order: 0.08 },
  { id: 'interaction', parts: ['bumperL', 'bumperR'], out: [0, 0.78, 0.5], tall: [0, 0.95, 0.4], spin: [-0.35, 0, 0], order: 0.05 },
  { id: 'systems', parts: ['dpad'], out: [-0.95, 0.5, 1.75], tall: [-0.1, 1.0, 1.5], spin: [0.25, 0.5, -0.3], order: 0 },
  { id: 'flow', parts: ['stickL', 'ringL'], out: [-0.75, -0.5, 1.75], tall: [-0.25, -0.75, 1.5], spin: [-0.35, 0.45, 0], order: 0.03 },
  { id: 'structure', parts: ['stickR'], out: [0.45, -0.62, 1.85], tall: [0.25, -0.85, 1.6], spin: [-0.35, -0.4, 0], order: 0.06 },
  { id: 'art', parts: ['btn0', 'btn1', 'btn2', 'btn3'], out: [0.72, 0.4, 1.7], tall: [0.05, 0.95, 1.5], spin: [0.15, -0.35, 0.2], order: 0 },
];

const boardTexture = () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#12276f'; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = '#3f66dd'; g.lineWidth = 2.4; g.lineCap = 'round';
  // deterministic traces: out of the processor, along 45 degree elbows
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    let x = 512 + (r() - 0.5) * 150, y = 206 + (r() - 0.5) * 130; const dir = x > 512 ? 1 : -1;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { const l = 20 + r() * 130, u = (r() - 0.5) * 90; x += dir * l; g.lineTo(x, y); x += dir * Math.abs(u); y += u; g.lineTo(x, y); }
    g.stroke(); g.fillStyle = '#d8b25c'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
  g.fillStyle = '#dfe8ff'; g.font = '600 20px Geist Variable, sans-serif'; g.fillText('HG-6754  REV B', 452, 110);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const batteryTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!;
  g.fillStyle = '#f4ead9'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#2450ff'; g.fillRect(0, 0, 512, 118);
  g.fillStyle = '#fff'; g.font = '600 40px Geist Variable, sans-serif'; g.fillText('+   Li-ion', 48, 76);
  g.fillStyle = '#0b0c0e'; g.font = '400 92px Instrument Serif, serif'; g.fillText('Curiosity', 46, 270);
  g.font = '500 30px Geist Mono Variable, monospace'; g.fillText('DOES NOT DEPLETE', 50, 340); g.fillText('VIZAG, IN', 50, 440);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const planar = (geo: THREE.BufferGeometry, w: number, h: number, cy = 0) => {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); uv[i * 2] = v.x / w + 0.5; uv[i * 2 + 1] = (v.y - cy) / h + 0.5; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
};

/** the studio: a sky dome with softboxes, baked once into the reflection map */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ float h = p.y*.5+.5; vec3 c = mix(vec3(.80,.74,.66), vec3(.42,.60,.98), smoothstep(.25,.75,h)); c = mix(c, vec3(.95,.97,1.), smoothstep(.75,1.,h)); gl_FragColor = vec4(c*.75,1.); }' }));
  s.add(dome);
  const card = (x: number, y: number, z: number, w: number, h: number, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 1.02), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  card(-5, 9, 6, 9, 3.2, 7); card(9, 4, 3, 2.2, 8, 4); card(-10, 1, 1, 1.4, 9, 3.4); card(3, -8, 5, 10, 3, 1.1); card(0, 5, -10, 14, 3, 3);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

export async function loadRig(renderer: THREE.WebGLRenderer, lite: boolean) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/model/controller.glb');
  const M = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ clearcoatRoughness: 0.22, ...o });
  const mat = {
    blue: M({ color: '#0f4dff', roughness: 0.4, clearcoat: lite ? 0 : 0.55 }),
    cream: M({ color: '#f3e4cb', roughness: 0.44, clearcoat: lite ? 0 : 0.35 }),
    ice: M({ color: '#8fb4ff', roughness: 0.2, clearcoat: lite ? 0 : 1, emissive: '#2f62ff', emissiveIntensity: 0.28 }),
    lamp: M({ color: '#cfe0ff', roughness: 0.25, emissive: '#6d9bff', emissiveIntensity: 0.7 }),
    board: M({ color: '#ffffff', roughness: 0.5, clearcoat: lite ? 0 : 0.6, map: boardTexture() }),
    chip: M({ color: '#191c26', roughness: 0.5 }),
    gold: M({ color: '#f0b94e', roughness: 0.25, metalness: 1 }),
    steel: M({ color: '#dfe5f2', roughness: 0.24, metalness: 1 }),
    pad: M({ color: '#b9d0ff', roughness: 0.6 }),
    battery: M({ color: '#ffffff', roughness: 0.5, map: batteryTexture() }),
  };
  const pick = (n: string) => n.startsWith('shell') ? mat.blue : n.startsWith('ring') || n.startsWith('grip') ? mat.ice : n === 'light' ? mat.lamp : n === 'board' ? mat.board : n === 'chips' ? mat.chip : n === 'gold' ? mat.gold
    : n.startsWith('screw') || n.startsWith('motor') ? mat.steel : n === 'pads' ? mat.pad : n === 'battery' ? mat.battery : mat.cream;

  const root = new THREE.Group();
  const units: Unit[] = UNITS.map((u) => {
    const group = new THREE.Group(); root.add(group);
    const parts = u.parts.map((name) => {
      const obj = gltf.scene.getObjectByName(name)!;
      const m = pick(name).clone(); const mats = [m]; const meshes: THREE.Mesh[] = [];
      obj.traverse((c) => { if (c instanceof THREE.Mesh) { if (name === 'board') planar(c.geometry, 2.9, 1.45, 0.1); if (name === 'battery') planar(c.geometry, 0.56, 0.56); c.material = m; c.castShadow = c.receiveShadow = !lite; c.userData.unit = u.id; meshes.push(c); } });
      return { name, obj, rest: obj.position.clone(), mats, meshes };
    });
    // pivot each unit round its own middle, so it can spin and dock on its own
    const box = new THREE.Box3(); parts.forEach((p) => box.expandByObject(p.obj));
    const centre = box.getCenter(new THREE.Vector3());
    parts.forEach((p) => { p.obj.position.sub(centre); p.rest.copy(p.obj.position); group.add(p.obj); });
    group.position.copy(centre);
    // the two shoulder buttons sit far apart; docked, they come together
    group.userData.gather = u.id === 'interaction' ? 0.45 : 1;
    group.userData.radius = (box.getSize(new THREE.Vector3()).length() / 2) * (u.id === 'interaction' ? 0.56 : 1);
    return { id: u.id, parts, out: new THREE.Vector3(...u.out), spin: new THREE.Euler(...u.spin), centre, order: u.order, group };
  });
  // a part a product did not need: still there, as frosted glass
  const glass = M({ color: '#a9c4ff', roughness: 0.3, clearcoat: 0, transparent: true, opacity: 0.13, depthWrite: false });
  const ghost = (u: Unit, on: boolean) => { if (u.group.userData.ghost === on) return; u.group.userData.ghost = on; u.parts.forEach((p) => p.meshes.forEach((c) => { c.material = on ? glass : p.mats[0]; c.castShadow = !on && !lite; })); };
  const spread = (tall: boolean) => units.forEach((u, i) => u.out.set(...(tall ? UNITS[i].tall : UNITS[i].out)));
  return { root, units, mat, ghost, spread, env: studio(renderer) };
}
export type Rig = Awaited<ReturnType<typeof loadRig>>;

// the few classes journey.ts needs, named one by one so the bundler can drop the rest of three
export const gl = { DirectionalLight: THREE.DirectionalLight, Euler: THREE.Euler, Matrix4: THREE.Matrix4, NeutralToneMapping: THREE.NeutralToneMapping, PCFSoftShadowMap: THREE.PCFSoftShadowMap, PerspectiveCamera: THREE.PerspectiveCamera, Quaternion: THREE.Quaternion, Scene: THREE.Scene, Vector3: THREE.Vector3, WebGLRenderer: THREE.WebGLRenderer };
