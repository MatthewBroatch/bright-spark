/** Every noise in the game, synthesised. Nothing plays until a user gesture unlocks the context. */
import type { Settings } from '../state/save';

type Ctx = AudioContext;
let ctx: Ctx | null = null, master: GainNode | null = null, noiseBuf: AudioBuffer | null = null;
let cfg = { volume: 0.7, muted: false, ambience: true };
type LoopName = 'hum' | 'street' | 'kettle' | 'radio' | 'tone';
const loops = new Map<LoopName, { stop: () => void; gain: GainNode }>();
let wanted: LoopName | null = null;

function level() { return cfg.muted ? 0 : cfg.volume * 0.9; }
function unlock() {
  if (!ctx) {
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      ctx = new C();
      master = ctx.createGain(); master.gain.value = level();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ctx = null; return; }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  if (wanted && !loops.has(wanted)) startLoop(wanted);
}
if (typeof window !== 'undefined') {
  for (const e of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(e, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend().catch(() => {}); else void ctx.resume().catch(() => {});
  });
}

const ready = () => ctx && master && !cfg.muted && ctx.state === 'running';
interface ToneOpts { f: number; to?: number; t?: number; type?: OscillatorType; g?: number; at?: number; a?: number; out?: AudioNode }
function tone({ f, to, t = 0.15, type = 'sine', g = 0.3, at = 0, a = 0.003, out }: ToneOpts) {
  if (!ctx || !master) return;
  const o = ctx.createOscillator(), v = ctx.createGain(), s = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), s + t);
  v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(g, s + a); v.gain.exponentialRampToValueAtTime(0.0008, s + t);
  o.connect(v); v.connect(out ?? master); o.start(s); o.stop(s + t + 0.03);
}
interface NoiseOpts { t?: number; g?: number; f?: number; q?: number; type?: BiquadFilterType; to?: number; at?: number; a?: number }
function noise({ t = 0.1, g = 0.3, f = 2000, q = 0.8, type = 'bandpass', to, at = 0, a = 0.001 }: NoiseOpts) {
  if (!ctx || !master || !noiseBuf) return;
  const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(), s = ctx.currentTime + at;
  n.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); if (to) b.frequency.exponentialRampToValueAtTime(to, s + t);
  v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(g, s + a); v.gain.exponentialRampToValueAtTime(0.0008, s + t);
  n.connect(b); b.connect(v); v.connect(master); n.start(s, Math.random()); n.stop(s + t + 0.03);
}

function startLoop(name: LoopName) {
  if (!ctx || !master || !noiseBuf || loops.has(name)) return;
  const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
  const nodes: AudioScheduledSourceNode[] = []; let timer: ReturnType<typeof setInterval> | undefined;
  const osc = (f: number, type: OscillatorType, v: number) => { const o = ctx!.createOscillator(), a = ctx!.createGain(); o.type = type; o.frequency.value = f; a.gain.value = v; o.connect(a); a.connect(g); o.start(); nodes.push(o); return { o, a }; };
  const wind = (f: number, q: number, v: number, type: BiquadFilterType = 'bandpass') => { const n = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), a = ctx!.createGain(); n.buffer = noiseBuf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.value = v; n.connect(b); b.connect(a); a.connect(g); n.start(); nodes.push(n); return { b, a }; };
  let vol = 1;
  if (name === 'hum') { osc(50, 'sine', 0.5); osc(100, 'triangle', 0.22); osc(150, 'sine', 0.06); vol = 0.07; }
  if (name === 'tone') { osc(2300, 'square', 0.3); vol = 0.05; }
  if (name === 'street') {
    const w = wind(320, 0.9, 0.5); const l = osc(0.09, 'sine', 0); const m = ctx.createGain(); m.gain.value = 160; l.o.connect(m); m.connect(w.b.frequency);
    vol = 0.11;
    const chime = () => { if (!ready()) return; const r = Math.random(); if (r < 0.3) [784, 659, 698, 523].forEach((f, i) => tone({ f, t: 1.6, g: 0.022, at: i * 0.5 })); else if (r < 0.55) { noise({ t: 1.8, g: 0.05, f: 240, to: 420, a: 0.7 }); } };
    timer = setInterval(chime, 9000);
  }
  if (name === 'kettle') { const w = wind(500, 0.6, 0.9); w.b.frequency.linearRampToValueAtTime(1700, ctx.currentTime + 60); vol = 0.12; }
  if (name === 'radio') {
    const mel = [392, 440, 494, 587, 494, 440, 392, 330, 294, 330, 392, 440, 392, 330, 294, 0]; let i = 0;
    timer = setInterval(() => { if (!ready()) return; const f = mel[i % mel.length]; if (f) tone({ f, t: 0.42, type: 'triangle', g: 0.05 }); if (i % 4 === 0) tone({ f: [98, 98, 131, 147][(i / 4 | 0) % 4], t: 0.7, g: 0.07 }); if (i % 2) noise({ t: 0.04, f: 7000, g: 0.012 }); i++; }, 270);
  }
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.7);
  loops.set(name, { gain: g, stop: () => { if (timer) clearInterval(timer); const t = ctx!.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.3); nodes.forEach(n => n.stop(t + 0.35)); } });
}

const play = (fn: () => void) => () => { if (ready()) try { fn(); } catch { /* sound is never worth a crash */ } };

export const sound = {
  configure(s: Settings) {
    cfg = { volume: s.volume, muted: s.muted, ambience: s.ambience };
    if (ctx && master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.03);
  },
  /** Background loops. 'street' and 'radio' respect the ambience setting. */
  loop(name: LoopName, on: boolean) {
    if (on && (name === 'street' || name === 'radio') && !cfg.ambience) on = false;
    if (on) { if (name === 'street' || name === 'kettle') wanted = name; if (ctx && ctx.state === 'running') startLoop(name); }
    else { if (wanted === name) wanted = null; loops.get(name)?.stop(); loops.delete(name); }
  },
  tick: play(() => { tone({ f: 1900, to: 1200, t: 0.035, type: 'triangle', g: 0.12 }); noise({ t: 0.02, f: 5000, g: 0.08 }); }),
  pick: play(() => { noise({ t: 0.05, f: 2600, g: 0.2 }); tone({ f: 420, to: 620, t: 0.06, g: 0.12 }); }),
  drop: play(() => { noise({ t: 0.07, f: 700, g: 0.2 }); tone({ f: 260, to: 150, t: 0.09, g: 0.16 }); }),
  /** Magnetic catch, then two ratchety turns of the screw. */
  nip: play(() => {
    noise({ t: 0.03, f: 3800, g: 0.45 }); tone({ f: 1250, to: 700, t: 0.05, type: 'square', g: 0.1 });
    [0.07, 0.115, 0.17].forEach((at, i) => { noise({ t: 0.035, f: 2200 + i * 500, g: 0.24, at, q: 3 }); tone({ f: 330 + i * 60, to: 250, t: 0.04, type: 'sawtooth', g: 0.06, at }); });
  }),
  hover: play(() => tone({ f: 900, t: 0.025, g: 0.05 })),
  snip: play(() => { noise({ t: 0.03, f: 5200, g: 0.4 }); noise({ t: 0.04, f: 3000, g: 0.35, at: 0.05 }); }),
  sleeve: play(() => { noise({ t: 0.16, f: 900, to: 3200, g: 0.25, q: 2 }); tone({ f: 500, to: 900, t: 0.12, g: 0.06, at: 0.08 }); }),
  rocker: play(() => { noise({ t: 0.025, f: 2400, g: 0.55 }); tone({ f: 210, to: 120, t: 0.05, type: 'square', g: 0.16 }); }),
  relay: play(() => { noise({ t: 0.015, f: 4200, g: 0.5 }); tone({ f: 1100, to: 500, t: 0.03, type: 'square', g: 0.09 }); }),
  /** Breaker going on: latch, then body. */
  clunk: play(() => { noise({ t: 0.04, f: 1500, g: 0.7 }); tone({ f: 150, to: 62, t: 0.17, type: 'triangle', g: 0.7 }); tone({ f: 620, to: 300, t: 0.04, type: 'square', g: 0.14 }); }),
  bigSwitch: play(() => { noise({ t: 0.08, f: 900, g: 0.8 }); tone({ f: 110, to: 38, t: 0.42, type: 'triangle', g: 1 }); noise({ t: 0.03, f: 3500, g: 0.5, at: 0.03 }); tone({ f: 50, t: 1, g: 0.28, at: 0.08, a: 0.15 }); }),
  trip: play(() => { noise({ t: 0.05, f: 2200, g: 0.9 }); tone({ f: 260, to: 70, t: 0.14, type: 'square', g: 0.35 }); noise({ t: 0.05, f: 900, g: 0.4, at: 0.06 }); }),
  bang: play(() => {
    noise({ t: 0.05, f: 6000, g: 1, type: 'highpass' }); noise({ t: 0.6, f: 2600, to: 120, g: 1.2, type: 'lowpass' });
    tone({ f: 130, to: 28, t: 0.6, type: 'sawtooth', g: 0.7 }); for (let i = 0; i < 7; i++) noise({ t: 0.025, f: 3000 + Math.random() * 4000, g: 0.3, at: 0.1 + Math.random() * 0.5 });
    noise({ t: 1.4, f: 500, to: 150, g: 0.12, at: 0.35, a: 0.2 });
  }),
  fuse: play(() => { tone({ f: 1700, to: 240, t: 0.1, type: 'square', g: 0.22 }); noise({ t: 0.12, f: 4200, to: 900, g: 0.6 }); }),
  crackle: play(() => { for (let i = 0; i < 16; i++) noise({ t: 0.02, f: 2000 + Math.random() * 5000, g: 0.3, at: Math.random() * 0.7, q: 2 }); tone({ f: 100, t: 0.7, type: 'sawtooth', g: 0.07 }); }),
  shock: play(() => { tone({ f: 100, t: 0.4, type: 'sawtooth', g: 0.6 }); tone({ f: 50, t: 0.45, type: 'square', g: 0.35 }); noise({ t: 0.3, f: 5000, g: 0.4 }); }),
  sizzle: play(() => noise({ t: 1.2, f: 5200, to: 2600, g: 0.18, a: 0.2, q: 0.5 })),
  lightOn: play(() => { [523, 784, 1047].forEach((f, i) => tone({ f, t: 0.9, g: 0.09, at: i * 0.045, a: 0.02 })); }),
  tickGood: play(() => { tone({ f: 880, t: 0.12, type: 'triangle', g: 0.2 }); tone({ f: 1320, t: 0.22, type: 'triangle', g: 0.18, at: 0.07 }); }),
  tickBad: play(() => { tone({ f: 220, to: 180, t: 0.2, type: 'triangle', g: 0.25 }); }),
  success: play(() => {
    const n = [392, 523, 659, 784, 659, 784, 1047]; const t = [0, .11, .22, .33, .5, .61, .72];
    n.forEach((f, i) => { tone({ f, t: i === 6 ? 1.1 : 0.24, type: 'triangle', g: 0.26, at: t[i] }); tone({ f: f / 2, t: 0.26, type: 'square', g: 0.05, at: t[i] }); });
  }),
  star: (i: number) => { if (ready()) { const f = [659, 831, 1047][i] ?? 1047; tone({ f, t: 0.7, g: 0.24 }); tone({ f: f * 2, t: 0.5, g: 0.1, at: 0.03 }); noise({ t: 0.2, f: 8000, g: 0.08 }); } },
  coin: play(() => { tone({ f: 988, t: 0.07, type: 'square', g: 0.09 }); tone({ f: 1319, t: 0.3, type: 'square', g: 0.09, at: 0.07 }); }),
  /** An old British phone: ring ring, then a wait. */
  ring: play(() => { for (const at of [0, 0.6]) { for (const f of [400, 450]) tone({ f, t: 0.42, type: 'triangle', g: 0.16, at, a: 0.02 }); for (let i = 0; i < 9; i++) tone({ f: i % 2 ? 1480 : 1180, t: 0.09, g: 0.09, at: at + i * 0.045 }); } }),
  /** Handset up, or down. */ handset: play(() => { noise({ t: 0.04, f: 1400, g: 0.5 }); tone({ f: 190, to: 120, t: 0.07, g: 0.3 }); noise({ t: 0.03, f: 2600, g: 0.3, at: 0.09 }); }),
  /** Holding your breath. */ drum: play(() => { tone({ f: 74, to: 44, t: 0.26, g: 0.8 }); tone({ f: 66, to: 40, t: 0.24, g: 0.5, at: 0.24 }); }),
  /** Something perfectly good going in a skip. */ skip: play(() => { noise({ t: 0.3, f: 500, to: 180, g: 0.7, type: 'lowpass' }); for (const [at, f] of [[0, 310], [0.07, 470], [0.16, 260], [0.27, 390]]) { tone({ f, to: f * 0.8, t: 0.22, type: 'square', g: 0.07, at }); noise({ t: 0.05, f: f * 6, g: 0.3, at }); } }),
  sad: play(() => { [[311, 0], [294, 0.26], [277, 0.52], [233, 0.78]].forEach(([f, at], i) => tone({ f, to: i === 3 ? f * 0.86 : f, t: i === 3 ? 0.9 : 0.24, type: 'triangle', g: 0.24, at })); }),
  beep: play(() => tone({ f: 1760, t: 0.09, type: 'square', g: 0.09 })),
  door: play(() => { [0, 0.13, 0.3].forEach(at => { tone({ f: 170, to: 100, t: 0.08, g: 0.5, at }); noise({ t: 0.03, f: 1200, g: 0.25, at }); }); }),
  fairy: (i: number) => { if (ready()) tone({ f: [523, 587, 659, 784, 880, 1047, 1175, 1319][i % 8], t: 0.5, g: 0.09 }); },
  rocket: play(() => { noise({ t: 0.6, f: 800, to: 4000, g: 0.12, a: 0.1 }); noise({ t: 0.5, f: 1800, to: 200, g: 0.5, at: 0.62, type: 'lowpass' }); for (let i = 0; i < 12; i++) noise({ t: 0.02, f: 6000, g: 0.14, at: 0.7 + Math.random() * 0.7 }); }),
  /** We Wish You a Merry Christmas, traditional. */
  carol: play(() => {
    const m: Array<[number, number]> = [[392, 1], [523, 1], [523, .5], [587, .5], [523, .5], [494, .5], [440, 1], [440, 1], [440, 1], [587, 1], [587, .5], [659, .5], [587, .5], [523, .5], [494, 1], [392, 1], [392, 1], [659, 1], [659, .5], [698, .5], [659, .5], [587, .5], [523, 1], [440, 1], [392, .5], [392, .5], [440, 1], [587, 1], [494, 1], [523, 2]];
    let at = 0; const b = 0.36;
    for (const [f, d] of m) { tone({ f: f * 2, t: d * b + 0.5, g: 0.13, at }); tone({ f: f * 4, t: 0.3, g: 0.04, at }); tone({ f, t: d * b + 0.1, type: 'triangle', g: 0.12, at }); at += d * b; }
  }),
};
