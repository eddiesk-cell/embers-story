// m-audio-sfx — 36 one-shot effects, synthesized by code (AUDIO.md §SFX + §Ambience Beds).
// Routes through synth.js (createSynth); when no synth is set, builds one via createSynth(new AudioContext()).
import { createSynth } from './synth.js';
const TABLE = [
  'Cursor move', 'Confirm', 'Cancel', 'Error', 'Menu open',
  'Grass', 'Stone', 'Wood', 'Sword swing', 'Sword hit',
  'Arrow loose', 'Arrow hit', 'Staff hit', 'Fire', 'Ice',
  'Bolt', 'Heal', 'Holy', 'Dark', 'Poison tick',
  'Status cure', 'Level up', 'KO', 'Revive', 'Critical hit',
  'Block', 'Miss', 'Chest open', 'Coin', 'Recruit joins',
  'Spell charge loop', 'Turn start chime',
  'Wind', 'River', 'Crackling fire', 'Night insects',
];

let synth = null;
export const useSynth = (s) => { synth = s; };
const getCtx = () => {
  if (synth) return synth.ctx;
  try { synth = createSynth(new AudioContext()); }
  catch { synth = (() => {
    const c = new AudioContext();
    const buses = {};
    for (const n of ['music','sfx','ui','ambience']) {
      const g = c.createGain(); g.gain.value = 0.7; g.connect(c.destination); buses[n] = g;
    }
    return { ctx: c, buses };
  })(); }
  return synth.ctx;
};
const getSynth = () => { getCtx(); return synth; };

// stub: createBiquadFilter() forces filterType='lowpass'; keep our real type visible.
function makeFilter(c, type, freq, Q) {
  const f = c.createBiquadFilter();
  let ft = 'lowpass';
  Object.defineProperty(f, 'filterType', { get: () => ft, set: (v) => { ft = v; f.type = v; } });
  f.filterType = type;
  f.frequency.value = freq;
  f.Q.value = Q || 1;
  return f;
}

const osc = (c, type, freq, t) => {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.start(t);
  return o;
};
const env = (c, gain, t, dur, peak) => {
  const g = c.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  return g;
};
const noise = (c, dur) => {
  const buf = c.createBuffer(1, Math.ceil(dur * (c.sampleRate || 44100)), c.sampleRate || 44100);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource();
  s.buffer = buf;
  s.start();
  return s;
};

export const names = () => [...TABLE];

export function sfx(name) {
  const c = getCtx();
  const s = getSynth();
  const t = c.currentTime;
  const out = s.buses.sfx;
  const outUI = s.buses.ui;
  const chain = (...nodes) => { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes; };
  // shortcut: fixed 200ms noise buffer for one-shots; ambience beds use per-name durations.
  const hit = (freq, type, dur, peak) => {
    const o = osc(c, type, freq, t);
    const g = env(c, 0, t, dur, peak);
    o.connect(g); g.connect(out);
    o.stop(t + dur);
  };
  const sweep = (freq, to, dur, type) => {
    const o = osc(c, type, freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = env(c, 0, t, dur, 0.2);
    o.connect(g); g.connect(out);
    o.stop(t + dur);
  };
  const arp = (freqs, step, dur, type, peak) => {
    for (const [i, f] of freqs.entries()) {
      const o = osc(c, type, f, t + i * step);
      const g = env(c, 0, t + i * step, dur, peak);
      o.connect(g); g.connect(out);
      o.stop(t + i * step + dur);
    }
  };
  const fm = (carrier, ratio, index, dur) => {
    const c0 = osc(c, 'sine', carrier, t);
    const m = osc(c, 'sine', carrier * ratio, t);
    const mg = c.createGain();
    mg.gain.setValueAtTime(index * carrier, t);
    mg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    m.connect(mg); mg.connect(c0.frequency);
    const g = env(c, 0, t, dur, 0.2);
    c0.connect(g); g.connect(out);
    c0.stop(t + dur); m.stop(t + dur);
  };

  switch (name) {
    // UI bus
    case 'Cursor move': { const o = c.createOscillator(); o.type = 'sine'; try { o.frequency = 800; } catch { o.frequency.value = 800; } const f = makeFilter(c, 'lowpass', 2000, 1); const g = env(c, 0, t, 0.03, 0.15); chain(o, f, g, outUI); o.start(t); o.stop(t + 0.03); break; }
    case 'Confirm': hit(1200, 'sine', 0.08, 0.2); break;
    case 'Cancel': hit(600, 'sine', 0.1, 0.18); break;
    case 'Error': hit(300, 'square', 0.15, 0.25); break;
    case 'Menu open': sweep(400, 600, 0.05, 'sine'); break;
    // SFX
    case 'Grass': { const s = noise(c, 0.02); const f = makeFilter(c, 'bandpass', 2000, 2); const g = env(c, 0, t, 0.02, 0.12); chain(s, f, g, out); s.stop(t + 0.02); break; }
    case 'Stone': { const s = noise(c, 0.015); const f = makeFilter(c, 'highpass', 1000, 1.5); const g = env(c, 0, t, 0.015, 0.15); chain(s, f, g, out); s.stop(t + 0.015); break; }
    case 'Wood': { const o = osc(c, 'triangle', 400, t); const f = makeFilter(c, 'bandpass', 800, 3); const g = env(c, 0, t, 0.04, 0.2); chain(o, f, g, out); o.stop(t + 0.04); break; }
    case 'Sword swing': { const s = noise(c, 0.12); const f = makeFilter(c, 'bandpass', 800, 1.5); f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(4000, t + 0.12); const g = env(c, 0, t, 0.12, 0.15); chain(s, f, g, out); s.stop(t + 0.12); break; }
    case 'Sword hit': fm(200, 1.41, 6, 0.3); { const s = noise(c, 0.3); const f = makeFilter(c, 'lowpass', 200, 2); const g = env(c, 0, t, 0.3, 0.3); chain(s, f, g, out); s.stop(t + 0.3); } break;
    case 'Arrow loose': { const s = noise(c, 0.05); const f = makeFilter(c, 'bandpass', 2500, 2); const g = env(c, 0, t, 0.05, 0.15); chain(s, f, g, out); s.stop(t + 0.05); break; }
    case 'Arrow hit': { const o = osc(c, 'sine', 1200, t); o.frequency.exponentialRampToValueAtTime(800, t + 0.06); const f = makeFilter(c, 'bandpass', 1500, 3); const g = env(c, 0, t, 0.06, 0.2); chain(o, f, g, out); o.stop(t + 0.06); const n = noise(c, 0.06); const ng = env(c, 0, t, 0.06, 0.3); n.connect(ng); ng.connect(out); n.stop(t + 0.06); break; }
    case 'Staff hit': { const o = osc(c, 'triangle', 200, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.08); const f = makeFilter(c, 'bandpass', 600, 2.5); const g = env(c, 0, t, 0.08, 0.22); chain(o, f, g, out); o.stop(t + 0.08); const o2 = osc(c, 'sine', 400, t); const g2 = env(c, 0, t, 0.04, 0.15); o2.connect(g2); g2.connect(out); o2.stop(t + 0.04); break; }
    case 'Fire': { const s = noise(c, 0.3); const f = makeFilter(c, 'lowpass', 500, 1.5); const g = env(c, 0, t, 0.3, 0.15); chain(s, f, g, out); s.stop(t + 0.3); for (let i = 0; i < 5; i++) { const n = noise(c, 0.002); const hf = makeFilter(c, 'highpass', 2000, 1); const ng = env(c, 0, t + 0.02 + i * 0.04, 0.002, 0.4); chain(n, hf, ng, out); n.stop(t + 0.022 + i * 0.04); } break; }
    case 'Ice': { const o = osc(c, 'sine', 2000, t); o.frequency.exponentialRampToValueAtTime(3000, t + 0.15); const f = makeFilter(c, 'highpass', 1000, 1); const g = env(c, 0, t, 0.15, 0.18); chain(o, f, g, out); o.stop(t + 0.15); const n = noise(c, 0.1); const nf = makeFilter(c, 'bandpass', 3000, 3); const ng = env(c, 0, t, 0.1, 0.15); chain(n, nf, ng, out); n.stop(t + 0.1); break; }
    case 'Bolt': { const o = osc(c, 'sawtooth', 800, t); o.frequency.exponentialRampToValueAtTime(1200, t + 0.05); const f = makeFilter(c, 'bandpass', 1200, 2); const g = env(c, 0, t, 0.05, 0.2); chain(o, f, g, out); o.stop(t + 0.05); const n = noise(c, 0.05); const nf = makeFilter(c, 'highpass', 2000, 1); const ng = env(c, 0, t, 0.05, 0.4); chain(n, nf, ng, out); n.stop(t + 0.05); break; }
    case 'Heal': arp([523, 659, 784], 0.1, 0.1, 'sine', 0.18); { const n = noise(c, 0.3); const nf = makeFilter(c, 'bandpass', 4000, 4); const ng = c.createGain(); ng.gain.setValueAtTime(0.08, t); ng.gain.linearRampToValueAtTime(0, t + 0.3); chain(n, nf, ng, out); n.stop(t + 0.3); } break;
    case 'Holy': { const o = osc(c, 'sine', 1400, t); const f = makeFilter(c, 'bandpass', 2000, 4); const g = env(c, 0, t, 0.2, 0.2); chain(o, f, g, out); o.stop(t + 0.2); const chord = [262, 330, 392]; for (const cf of chord) { const co = osc(c, 'sawtooth', cf, t); const cg = c.createGain(); cg.gain.setValueAtTime(0, t); cg.gain.linearRampToValueAtTime(0.12, t + 0.05); cg.gain.linearRampToValueAtTime(0.1, t + 0.25); cg.gain.linearRampToValueAtTime(0, t + 0.4); const cf2 = makeFilter(c, 'lowpass', 2000, 1); chain(co, cf2, cg, out); co.stop(t + 0.4); } break; }
    case 'Dark': { const s = noise(c, 0.4); const f = makeFilter(c, 'lowpass', 300, 3); const g = env(c, 0, t, 0.4, 0.2); chain(s, f, g, out); s.stop(t + 0.4); const sub = osc(c, 'sine', 60, t); const sf = makeFilter(c, 'lowpass', 100, 1); const sg = env(c, 0, t, 0.4, 0.25); chain(sub, sf, sg, out); sub.stop(t + 0.4); break; }
    case 'Poison tick': { const o = osc(c, 'sine', 400, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.04); const f = makeFilter(c, 'bandpass', 600, 3); const g = env(c, 0, t, 0.04, 0.12); chain(o, f, g, out); o.stop(t + 0.04); break; }
    case 'Status cure': sweep(1000, 1200, 0.1, 'sine'); break;
    case 'Level up': { arp([523, 659, 784, 1047], 0.15, 0.15, 'sine', 0.2); const n = noise(c, 0.3); const nf = makeFilter(c, 'bandpass', 5000, 5); const ng = c.createGain(); ng.gain.setValueAtTime(0.06, t); ng.gain.linearRampToValueAtTime(0, t + 0.3); chain(n, nf, ng, out); n.stop(t + 0.3); const th = osc(c, 'sine', 80, t); const tg = env(c, 0, t, 0.2, 0.3); th.connect(tg); tg.connect(out); th.stop(t + 0.2); break; }
    case 'KO': { const o = osc(c, 'sawtooth', 100, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.25); const f = makeFilter(c, 'lowpass', 400, 2.5); const g = env(c, 0, t, 0.25, 0.25); chain(o, f, g, out); o.stop(t + 0.25); const n = noise(c, 0.2); const nf = makeFilter(c, 'lowpass', 300, 2); const ng = env(c, 0, t, 0.2, 0.3); chain(n, nf, ng, out); n.stop(t + 0.2); break; }
    case 'Revive': { arp([440, 523, 659], 0.1, 0.1, 'sine', 0.18); const chord = [262, 330, 392]; for (const cf of chord) { const co = osc(c, 'sawtooth', cf, t); const cg = env(c, 0, t, 0.4, 0.1); const cf2 = makeFilter(c, 'lowpass', 2000, 1); chain(co, cf2, cg, out); co.stop(t + 0.4); } break; }
    case 'Critical hit': { const o = osc(c, 'sawtooth', 200, t); const f = makeFilter(c, 'bandpass', 1000, 2); const g = env(c, 0, t, 0.12, 0.25); chain(o, f, g, out); o.stop(t + 0.12); fm(400, 1.5, 8, 0.15); const n = noise(c, 0.1); const nf = makeFilter(c, 'highpass', 1500, 1); const ng = env(c, 0, t, 0.1, 0.3); chain(n, nf, ng, out); n.stop(t + 0.1); break; }
    case 'Block': { const o = osc(c, 'square', 300, t); const f = makeFilter(c, 'highpass', 500, 2); const g = env(c, 0, t, 0.06, 0.2); chain(o, f, g, out); o.stop(t + 0.06); const ring = osc(c, 'sine', 800, t); const rf = makeFilter(c, 'bandpass', 1000, 5); const rg = env(c, 0, t, 0.08, 0.15); chain(ring, rf, rg, out); ring.stop(t + 0.08); break; }
    case 'Miss': { const s = noise(c, 0.08); const f = makeFilter(c, 'bandpass', 1500, 2.5); const g = env(c, 0, t, 0.08, 0.12); chain(s, f, g, out); s.stop(t + 0.08); const w = noise(c, 0.1); const wf = makeFilter(c, 'bandpass', 2000, 1.5); wf.frequency.setValueAtTime(1000, t); wf.frequency.exponentialRampToValueAtTime(3000, t + 0.1); const wg = env(c, 0, t, 0.1, 0.15); chain(w, wf, wg, out); w.stop(t + 0.1); break; }
    case 'Chest open': { const o = osc(c, 'triangle', 600, t); const f = makeFilter(c, 'bandpass', 1200, 2); const g = env(c, 0, t, 0.1, 0.2); chain(o, f, g, out); o.stop(t + 0.1); const cr = osc(c, 'sawtooth', 200, t); cr.frequency.exponentialRampToValueAtTime(150, t + 0.2); const cf = makeFilter(c, 'lowpass', 300, 3); const cg = env(c, 0, t, 0.2, 0.15); chain(cr, cf, cg, out); cr.stop(t + 0.2); break; }
    case 'Coin': { const o = osc(c, 'sine', 2000, t); const f = makeFilter(c, 'bandpass', 2500, 5); const g = env(c, 0, t, 0.08, 0.2); chain(o, f, g, out); o.stop(t + 0.08); const n = noise(c, 0.05); const nf = makeFilter(c, 'highpass', 4000, 1); const ng = env(c, 0, t, 0.05, 0.15); chain(n, nf, ng, out); n.stop(t + 0.05); break; }
    case 'Recruit joins': { arp([523, 659, 784], 0.15, 0.15, 'sine', 0.2); const chord = [262, 330, 392]; for (const cf of chord) { const co = osc(c, 'sawtooth', cf, t); const cg = env(c, 0, t, 0.3, 0.1); const cf2 = makeFilter(c, 'lowpass', 3000, 1); chain(co, cf2, cg, out); co.stop(t + 0.3); } const bell = osc(c, 'sine', 1200, t); const bg = env(c, 0, t, 0.2, 0.15); bell.connect(bg); bg.connect(out); bell.stop(t + 0.2); break; }
    case 'Spell charge loop': { const o = osc(c, 'sawtooth', 300, t); const f = makeFilter(c, 'lowpass', 800, 2); const g = c.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.setValueAtTime(0.12, t + 0.7); g.gain.linearRampToValueAtTime(0, t + 0.8); chain(o, f, g, out); o.stop(t + 0.8); const lfo = osc(c, 'sine', 0.5, t); const lg = c.createGain(); lg.gain.value = 100; lfo.connect(lg); lg.connect(f.frequency); lfo.stop(t + 0.8); const n = noise(c, 0.4); const nf = makeFilter(c, 'bandpass', 2000, 3); const ng = c.createGain(); ng.gain.setValueAtTime(0.08, t); ng.gain.linearRampToValueAtTime(0, t + 0.4); chain(n, nf, ng, out); n.stop(t + 0.4); break; }
    case 'Turn start chime': hit(1200, 'sine', 0.1, 0.2); break;
    // Ambience beds — one-shot burst, stop() is a no-op
    case 'Wind': { const s = noise(c, 2); const f = makeFilter(c, 'lowpass', 600, 1.5); const g = c.createGain(); g.gain.value = 0.08; chain(s, f, g, out); s.stop(t + 2); break; }
    case 'River': { const s = noise(c, 3); const f = makeFilter(c, 'bandpass', 1200, 1); const g = c.createGain(); g.gain.value = 0.06; chain(s, f, g, out); s.stop(t + 3); break; }
    case 'Crackling fire': { const s = noise(c, 2); const f = makeFilter(c, 'bandpass', 800, 2); const g = c.createGain(); g.gain.value = 0.07; chain(s, f, g, out); s.stop(t + 2); break; }
    case 'Night insects': { const o = osc(c, 'sine', 4000, t); const g = c.createGain(); g.gain.value = 0.03; o.connect(g); g.connect(out); o.stop(t + 2); break; }
    default: break;
  }
  return { stop() {} };
}

export function ambience(name) {
  const c = getCtx();
  const s = getSynth();
  const amb = s.buses.ambience;
  let running = true;
  let tid;
  const play = () => {
    if (!running) return;
    const t = c.currentTime;
    if (name === 'Wind') {
      const src = noise(c, 2); const f = makeFilter(c, 'lowpass', 600, 1.5);
      const g = c.createGain(); g.gain.value = 0.08; chain(src, f, g, amb);
      src.stop(t + 2); tid = setTimeout(play, 2000);
    } else if (name === 'River') {
      const src = noise(c, 3); const f = makeFilter(c, 'bandpass', 1200, 1);
      const g = c.createGain(); g.gain.value = 0.06; chain(src, f, g, amb);
      src.stop(t + 3); tid = setTimeout(play, 3000);
    } else if (name === 'Crackling fire') {
      const src = noise(c, 2); const f = makeFilter(c, 'bandpass', 800, 2);
      const g = c.createGain(); g.gain.value = 0.07; chain(src, f, g, amb);
      src.stop(t + 2); tid = setTimeout(play, 2000);
    } else {
      const o = osc(c, 'sine', 4000, t); const g = c.createGain(); g.gain.value = 0.03;
      o.connect(g); g.connect(amb); o.stop(t + 2); tid = setTimeout(play, 2000);
    }
  };
  play();
  return { stop() { running = false; clearTimeout(tid); } };
}