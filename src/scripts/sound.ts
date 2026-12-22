// EARTH-6754 sound engine. Original: every cue is synthesized here with Web Audio.
// Off by default; plays only after the visitor turns it on. State persists across routes.
export type Cue = 'thwip' | 'swing' | 'impact' | 'sense' | 'rift' | 'success' | 'tick' | 'tear' | 'part' | 'join';
const KEY = 'e6754-sound';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bed: { stop: () => void } | null = null;
let last = 0;

export const isOn = () => localStorage.getItem(KEY) === 'on';
export const volume = () => Number(localStorage.getItem(`${KEY}-vol`) ?? 0.7);

function ac() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = volume() * 0.5;
    master.connect(ctx.destination);
  }
  return ctx;
}
function noise(c: AudioContext, dur: number) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b; return s;
}
function env(g: GainNode, t: number, a: number, peak: number, r: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
}

export function play(cue: Cue) {
  if (!isOn()) return;
  const now = performance.now();
  if (now - last < 40 && cue !== 'impact') return;
  last = now;
  const c = ac(), t = c.currentTime, out = master!;
  const g = c.createGain(); g.connect(out);
  if (cue === 'thwip') {
    const n = noise(c, 0.22), f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.18);
    n.connect(f).connect(g); env(g, t, 0.005, 0.9, 0.2); n.start(t); n.stop(t + 0.24);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(220, t + 0.12);
    o.connect(og).connect(out); env(og, t, 0.003, 0.25, 0.12); o.start(t); o.stop(t + 0.16);
  } else if (cue === 'swing') {
    const n = noise(c, 0.9), f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.45); f.frequency.exponentialRampToValueAtTime(400, t + 0.85);
    n.connect(f).connect(g); env(g, t, 0.25, 0.7, 0.6); n.start(t); n.stop(t + 0.9);
  } else if (cue === 'impact' || cue === 'tear') {
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(cue === 'tear' ? 120 : 90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    o.connect(g); env(g, t, 0.004, 1, 0.42); o.start(t); o.stop(t + 0.5);
    const n = noise(c, 0.3), ng = c.createGain(), f = c.createBiquadFilter();
    f.type = cue === 'tear' ? 'highpass' : 'lowpass'; f.frequency.value = cue === 'tear' ? 1800 : 900;
    n.connect(f).connect(ng).connect(out); env(ng, t, 0.002, cue === 'tear' ? 0.6 : 0.4, cue === 'tear' ? 0.28 : 0.12); n.start(t); n.stop(t + 0.32);
  } else if (cue === 'sense') {
    [880, 1320].forEach((fq, i) => { const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = fq; o.connect(og).connect(out); env(og, t + i * 0.06, 0.01, 0.12, 0.3); o.start(t + i * 0.06); o.stop(t + 0.5); });
  } else if (cue === 'rift') {
    const o = c.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(180, t); o.frequency.setValueAtTime(760, t + 0.05); o.frequency.setValueAtTime(320, t + 0.1);
    o.connect(g); env(g, t, 0.002, 0.22, 0.16); o.start(t); o.stop(t + 0.2);
  } else if (cue === 'success') {
    [523.25, 659.25, 987.77].forEach((fq, i) => { const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.value = fq; o.connect(og).connect(out); env(og, t + i * 0.09, 0.01, 0.3, 0.5); o.start(t + i * 0.09); o.stop(t + 1); });
  } else if (cue === 'part' || cue === 'join') {
    // a plastic shell letting go, or clicking shut: two short knocks, falling when it closes
    (cue === 'part' ? [0, 0.055] : [0, 0.04]).forEach((d, i) => {
      const n = noise(c, 0.05), f = c.createBiquadFilter(), ng = c.createGain(); f.type = 'bandpass'; f.Q.value = 9;
      f.frequency.value = cue === 'part' ? [1500, 2300][i] : [2100, 1100][i];
      n.connect(f).connect(ng).connect(out); env(ng, t + d, 0.001, 1.1, 0.045); n.start(t + d); n.stop(t + d + 0.06);
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(cue === 'part' ? 190 : 150, t + d); o.frequency.exponentialRampToValueAtTime(70, t + d + 0.07);
      o.connect(og).connect(out); env(og, t + d, 0.001, 0.5, 0.07); o.start(t + d); o.stop(t + d + 0.1);
    });
  } else if (cue === 'tick') {
    const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 2400; o.connect(g); env(g, t, 0.001, 0.05, 0.03); o.start(t); o.stop(t + 0.05);
  }
}

function startBed() {
  if (bed || !isOn()) return;
  const c = ac();
  const n = noise(c, 4); n.loop = true;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = c.createGain(); g.gain.value = 0.05;
  n.connect(f).connect(g).connect(master!); n.start();
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg).connect(f.frequency); lfo.start();
  bed = { stop: () => { n.stop(); lfo.stop(); bed = null; } };
}

export function setOn(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) { ac().resume(); startBed(); play('sense'); } else { bed?.stop(); ctx?.suspend(); }
  document.documentElement.dataset.sound = on ? 'on' : 'off';
  dispatchEvent(new CustomEvent('e6754:sound', { detail: on }));
}
export function setVolume(v: number) {
  localStorage.setItem(`${KEY}-vol`, String(v));
  if (master) master.gain.value = v * 0.5;
}
