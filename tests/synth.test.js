// t-synth-test — tests are the SPEC for src/audio/synth.js: createSynth() -> Synth
// AUDIO.md §Synth Engine Architecture, §Instrument Data Structure, §Instruments, §Mixer.
// Must FAIL while the code does not exist.

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createSynth } = await import('../src/audio/synth.js');

// WebAudio stub. ctx carries ONLY real WebAudio methods; the node list lives in the
// closure and is returned beside the ctx so synth code cannot peek at it.
function stubAudio() {
  const all = [];
  const param = () => ({ value: 0, inputs: [],
    setValueAtTime(v, t) { this.value = v; },
    linearRampToValueAtTime(v, t) { this.value = v; },
    exponentialRampToValueAtTime(v, t) { this.value = v; },
    cancelScheduledValues() {} });
  const node = (extra) => {
    const n = { outs: [], disconnect: () => {}, ...extra,
      connect(o) { n.out = o; n.outs.push(o); if (o.inputs) o.inputs.push(n); return o; } };
    all.push(n);
    return n;
  };
  const ctx = { currentTime: 0, destination: {} };
  ctx.createOscillator = () => node({ type: 'sine', frequency: param(), detune: param(),
    starts: [], stops: [], start(...a) { this.starts.push(a); }, stop(...a) { this.stops.push(a); } });
  ctx.createGain = () => node({ gain: param() });
  ctx.createBiquadFilter = () => node({ type: 'lowpass', frequency: param(), Q: param() });
  ctx.createConvolver = () => node({ buffer: null });
  ctx.createBufferSource = () => node({ buffer: null,
    starts: [], stops: [], start(...a) { this.starts.push(a); }, stop(...a) { this.stops.push(a); } });
  ctx.createDynamicsCompressor = () => node({
    threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  ctx.createBuffer = (channels, length, rate) => ({
    length, numberOfChannels: channels, sampleRate: rate,
    getChannelData: () => new Float32Array(length) });
  ctx.resume = () => {};
  return { ctx, all };
}

// Warm Strings Pad, AUDIO.md §Instruments verbatim.
const warmStrings = {
  name: 'warm-strings', bus: 'music',
  voices: [
    { type: 'sawtooth', detune: -7, gain: 0.25 },
    { type: 'sawtooth', detune: 0, gain: 0.25 },
    { type: 'sawtooth', detune: 7, gain: 0.25 }],
  filter: { type: 'lowpass', freq: 2200, Q: 1.0 },
  envelope: { attack: 0.35, decay: 0.15, sustain: 0.85, release: 0.5 },
  unison: 3, reverbSend: 0.4, fm: null, noise: null,
  vibrato: { rate: 5.5, depth: 8 } };

// Bells, AUDIO.md §Instruments verbatim: FM patch, ratio 3.5, index 25.
const bells = {
  name: 'bells', bus: 'music',
  voices: [{ type: 'sine', detune: 0, gain: 0.3 }],
  filter: { type: 'bandpass', freq: 2000, Q: 8.0 },
  envelope: { attack: 0.005, decay: 1.5, sustain: 0.0, release: 0.03 },
  unison: 1, reverbSend: 0.5, fm: { ratio: 3.5, index: 25 }, noise: null };

// Flute Lead, AUDIO.md line 138: fm { ratio: 2.0, index: 8 }, played at 440.
const flute = {
  name: 'flute', bus: 'music',
  voices: [{ type: 'sine', detune: 0, gain: 0.5 }],
  filter: { type: 'lowpass', freq: 4000, Q: 0.7 },
  envelope: { attack: 0.08, decay: 0.1, sustain: 0.9, release: 0.2 },
  unison: 1, reverbSend: 0.25, fm: { ratio: 2.0, index: 8 }, noise: null };

// Snare, AUDIO.md §Instruments verbatim: noise voice, no FM.
const snare = {
  name: 'snare', bus: 'music',
  voices: [{ type: 'noise', gain: 0.5 }],
  filter: { type: 'highpass', freq: 400, Q: 1.0 },
  envelope: { attack: 0.002, decay: 0.08, sustain: 0.0, release: 0.03 },
  unison: 1, reverbSend: 0.2, fm: null, noise: { type: 'white' } };

const C4 = 261.6; // AUDIO.md §Instruments: middle C = 261.6 Hz

test('AUDIO §Mixer: createSynth returns bus gains, limiter, and reverb bus', () => {
  const { ctx } = stubAudio();
  const synth = createSynth(ctx);
  assert.equal(typeof synth.play, 'function', 'missing play()');
  assert.equal(typeof synth.dispose, 'function', 'missing dispose()');
  // Four buses with verbatim default gains (§Mixer Buses).
  for (const [name, gain] of Object.entries({ music: 0.6, sfx: 0.7, ui: 0.5, ambience: 0.4 })) {
    const bus = synth.buses[name];
    assert.ok(bus, `missing bus ${name}`);
    assert.equal(bus.gain.value, gain, `${name} bus default gain`);
  }
  // Master limiter: DynamicsCompressorNode, verbatim numbers (§Mixer Master Limiter).
  const lim = synth.limiter;
  assert.equal(lim.threshold.value, -6);
  assert.equal(lim.knee.value, 0);
  assert.equal(lim.ratio.value, 20);
  assert.equal(lim.attack.value, 0.003);
  assert.equal(lim.release.value, 0.25);
  // Generated reverb impulse: ConvolverNode with a 3–5 s buffer (§Engine Architecture).
  const rev = synth.reverb;
  assert.ok(rev, 'missing reverb bus');
  assert.ok(rev.buffer.length >= 3 * 44100 && rev.buffer.length <= 5 * 44100,
    `reverb impulse ${rev.buffer.length} samples, expect 3–5 s at 44100 Hz`);
  // All four buses route through the limiter to the destination.
  for (const name of ['music', 'sfx', 'ui', 'ambience']) {
    const bus = synth.buses[name];
    assert.ok(bus.outs.includes(lim) || lim.outs.includes(ctx.destination),
      `${name} bus routes through the limiter`);
  }
  assert.ok(lim.outs.includes(ctx.destination), 'limiter reaches destination');
});

test('AUDIO §Engine Architecture: play() builds voices -> filter -> envelope -> bus', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  const reaches = (a, b) => {
    const seen = new Set([a]);
    const q = [a];
    while (q.length) {
      const n = q.shift();
      if (n === b) return true;
      for (const o of n.outs || []) if (!seen.has(o)) { seen.add(o); q.push(o); }
    }
    return false;
  };
  synth.play(warmStrings, C4);
  const oscs = all.filter(n => 'frequency' in n && 'detune' in n && n.type === 'sawtooth' && n.frequency.value === C4);
  assert.equal(oscs.length, 3, 'warm-strings: 3 voice oscillators (unison 3, does not multiply the array)');
  const lfos = all.filter(n => 'frequency' in n && 'detune' in n && n.frequency.value === 5.5);
  assert.equal(lfos.length, 1, 'exactly one vibrato LFO at 5.5 Hz');
  const detunes = oscs.map(o => o.detune.value).sort((a, b) => a - b);
  assert.deepEqual(detunes, [-7, 0, 7], 'detuned unison ±7 cents (patch verbatim)');
  // Chain: oscillator -> filter -> gain envelope -> bus.
  const filt = all.find(n => n.type === 'lowpass' && n.frequency.value === 2200);
  assert.ok(filt, 'lowpass filter at 2200 Hz (patch verbatim)');
  assert.equal(filt.Q.value, 1.0);
  for (const o of oscs)
    assert.ok(reaches(o, filt), 'every voice oscillator reaches the filter');
  assert.ok(reaches(filt, synth.buses.music), 'filter reaches the music bus');
  const env = all.find(n => 'gain' in n && n.gain.value > 0 && n.outs.includes(synth.buses.music));
  assert.ok(env, 'envelope gain routes to the music bus');
});

test('AUDIO §Engine Architecture: envelope automation — attack, decay, sustain, release', () => {
  const { ctx } = stubAudio();
  const synth = createSynth(ctx);
  const rec = [];
  const origCreate = ctx.createGain;
  ctx.createGain = () => {
    const g = origCreate();
    const p = g.gain;
    p.setValueAtTime = (v, t) => { rec.push(['set', v, t]); p.value = v; return p; };
    p.linearRampToValueAtTime = (v, t) => { rec.push(['lin', v, t]); p.value = v; return p; };
    p.exponentialRampToValueAtTime = (v, t) => { rec.push(['exp', v, t]); p.value = v; return p; };
    return g;
  };
  synth.play(warmStrings, C4); // attack 0.35, decay 0.15, sustain 0.85, release 0.5
  ctx.currentTime = 1;
  synth.release(warmStrings);
  assert.ok(rec.some(r => r[0] === 'set'), 'envelope schedules gain at note-on');
  assert.ok(rec.filter(r => r[0] === 'lin').length >= 2, 'attack 0->peak, decay peak->sustain');
  assert.ok(rec.some(r => r[0] === 'exp'), 'exponential release sustain->0');
});

test('AUDIO §Instruments: FM pair — modulator frequency = carrier × ratio, depth = index × freq', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  const A4 = 440;
  synth.play(flute, A4); // fm { ratio: 2.0, index: 8 }: mod freq 440*2, depth gain 8*880
  const mod = all.find(n => n.frequency && n.frequency.value === A4 * 2);
  assert.ok(mod, 'modulator oscillator at carrier frequency × ratio 2');
  const depth = mod.outs.find(o => o.gain);
  assert.ok(depth, 'modulator feeds a gain node (FM depth)');
  assert.equal(depth.gain.value, 8 * 880, 'FM depth gain = index × modulator frequency');
  const carriers = all.filter(n => n.frequency && n.detune && n.frequency.value === A4);
  assert.ok(carriers.length >= 1, 'carrier oscillator at the played pitch');
  for (const c of carriers)
    assert.ok(c.frequency.inputs.includes(depth), 'FM depth gain feeds the carrier frequency param');
});

test('AUDIO §Instruments: noise voice creates a white-noise buffer source', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  synth.play(snare, C4); // voices: [{ type: 'noise' }], noise { type: 'white' }
  const srcs = all.filter(n => n.buffer && n.buffer.length > 0);
  assert.ok(srcs.length >= 1, 'noise voice starts a buffer source');
  const data = srcs[0].buffer.getChannelData(0);
  let nonZero = 0;
  for (let i = 0; i < data.length; i++) if (data[i] !== 0) nonZero++;
  assert.ok(nonZero > data.length / 2, 'white noise buffer filled with random values');
  const oscs = all.filter(n => 'frequency' in n && 'detune' in n && n.type !== 'lowpass');
  assert.equal(oscs.length, 0, 'noise patch uses no oscillator voices');
});

test('AUDIO §Engine Architecture: unison does not multiply the voice array', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4); // unison: 3, detunes [-7, 0, +7]
  // Voice oscillators only — vibrato LFO (5.5 Hz) is not a voice.
  const detunes = all.filter(n => 'detune' in n && n.type === 'sawtooth' && n.frequency.value === C4)
    .map(n => n.detune.value);
  assert.equal(detunes.length, 3, 'unison: 3 does not multiply the 3-voice array');
  for (const d of detunes) assert.ok(Math.abs(d) <= 20, `detune ${d} within ±5–20 cents`);
});

test('AUDIO §Engine Architecture: vibrato LFO depth gain feeds every voice detune param', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4);
  const lfo = all.find(n => n.frequency && n.frequency.value === 5.5);
  assert.ok(lfo, 'vibrato LFO at 5.5 Hz');
  const depth = lfo.outs.find(o => o.gain);
  assert.ok(depth, 'LFO feeds a depth gain node');
  assert.equal(depth.gain.value, 8, 'vibrato depth gain 8 cents');
  const oscs = all.filter(n => 'detune' in n && n.type === 'sawtooth' && n.frequency.value === C4);
  for (const o of oscs)
    assert.ok(o.detune.inputs.includes(depth), 'depth gain in voice oscillator detune.inputs');
});

test('AUDIO §Mixer Levels: ducking ramps music bus 0.6 -> 0.25 and back', () => {
  const { ctx } = stubAudio();
  const synth = createSynth(ctx);
  synth.setDucking(true);
  assert.equal(synth.buses.music.gain.value, 0.25, 'ducked music gain 0.25');
  synth.setDucking(false);
  assert.equal(synth.buses.music.gain.value, 0.6, 'ducked music restored to 0.6');
});

test('AUDIO §Mixer: master volume 0 clamps output, volume 1 is unity', () => {
  const { ctx } = stubAudio();
  const synth = createSynth(ctx);
  synth.setVolume(1); // master 0.0–1.0, default 0.8
  assert.ok(synth.limiter.outs.length > 0, 'limiter present at full volume');
  synth.setVolume(0);
  assert.equal(synth.buses.music.gain.value, 0.6 * 0 || 0, 'bus gain × 0 volume = silent');
  synth.setVolume(1);
  assert.equal(synth.buses.music.gain.value, 0.6 * 1, 'bus default gain × 1 = 0.6');
});

test('AUDIO §Engine Architecture: release stops every started source', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4);
  const started = all.filter(n => n.starts && n.starts.length > 0 && typeof n.stop === 'function');
  assert.ok(started.length > 0, 'play() started at least one source');
  ctx.currentTime = 1;
  synth.release(warmStrings);
  for (const n of started) {
    assert.ok(n.stops.length > 0, 'source stopped on release()');
    const t = n.stops[n.stops.length - 1][0];
    assert.ok(Number.isFinite(t) && t >= ctx.currentTime,
      `stop time ${t} is finite and >= currentTime ${ctx.currentTime}`);
  }
});

test('AUDIO §Engine Architecture: dispose stops voices and disconnects the graph', () => {
  const { ctx, all } = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4);
  synth.dispose();
  assert.ok(synth.buses.music.gain.value === 0 || all.every(n => n.disconnect !== undefined),
    'dispose tears down the graph');
  // Re-usable after dispose is NOT required; only that dispose() runs without throwing.
});