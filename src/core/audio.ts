import { store } from './store';

/** Svi zvukovi su sintetisani u WebAudio — nula fajlova, nula licenci. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function ac() {
  if (!store.sound) return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.5, delay = 0, slideTo?: number) {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.3, delay = 0, filterFreq = 2000, q = 1) {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filterFreq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  click: () => tone(1800, 0.03, 'square', 0.06),
  chip: () => {
    noise(0.05, 0.5, 0, 4200, 3);
    tone(2600, 0.04, 'triangle', 0.08, 0.01);
  },
  card: () => noise(0.09, 0.45, 0, 2800, 0.8),
  flip: () => noise(0.06, 0.35, 0, 1600, 1.2),
  tick: () => tone(3200, 0.015, 'square', 0.04),
  reelStop: () => {
    noise(0.06, 0.4, 0, 700, 1.5);
    tone(140, 0.08, 'sine', 0.25);
  },
  gem: () => {
    tone(1320, 0.12, 'triangle', 0.18);
    tone(1980, 0.18, 'sine', 0.12, 0.05);
  },
  boom: () => {
    noise(0.6, 0.9, 0, 180, 0.6);
    tone(90, 0.5, 'sawtooth', 0.25, 0, 30);
  },
  kick: () => {
    tone(160, 0.12, 'sine', 0.5, 0, 60);
    noise(0.05, 0.4, 0, 900, 1);
  },
  net: () => noise(0.35, 0.35, 0, 600, 0.5),
  crowd: () => noise(1.4, 0.18, 0, 900, 0.3),
  roll: () => noise(1.2, 0.2, 0, 220, 0.4),
  pins: () => {
    for (let i = 0; i < 6; i++) noise(0.12, 0.35, i * 0.035, 1800 + Math.random() * 1500, 4);
  },
  lose: () => {
    tone(330, 0.18, 'triangle', 0.12);
    tone(247, 0.3, 'triangle', 0.12, 0.14);
  },
  win: (big = false) => {
    const notes = big ? [523, 659, 784, 1047, 1319] : [659, 880, 1175];
    notes.forEach((n, i) => tone(n, big ? 0.35 : 0.22, 'triangle', 0.16, i * 0.08));
    if (big) notes.forEach((n, i) => tone(n * 2, 0.4, 'sine', 0.05, 0.05 + i * 0.08));
  },
  ball: () => tone(2400 + Math.random() * 800, 0.02, 'sine', 0.05),
};
