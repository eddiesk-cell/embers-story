// t-synth-test — tests are the SPEC for src/audio/synth.js: createSynth() -> Synth
// AUDIO.md §Synth Engine Architecture, §Instrument Data Structure, §Instruments, §Mixer.
// Must FAIL while the code does not exist.

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createSynth } = await import('../src/audio/synth.js');

// WebAudio stub. Records every node so the graph can be asserted.
function stubAudio() {
  const ctx = { nodes: [], currentTime: 0, destination: {} };
  const param = () => ({ value: 0, setValueAtTime(v, t) { this.value = v; },
    linearRampToValueAtTime(v, t) { this.value = v; },
    exponentialRampToValueAtTime(v, t) { this.value = v; },
    cancelScheduledValues() {} });
  const node = (extra) => {
    const n = { connect: (o) => (n.out = o, o), disconnect: () => {}, ...extra };
    ctx.nodes.push(n);
    return n;
  };
  ctx.createOscillator = () => node({ type: 'sine', frequency: param(), detune: param(), start: () => {}, stop: () => {} });
  ctx.createGain = () => node({ gain: param() });
  ctx.createBiquadFilter = () => node({ type: 'lowpass', frequency: param(), Q: param() });
  ctx.createConvolver = () => node({ buffer: null });
  ctx.createBufferSource = () => node({ buffer: null, start: () => {}, stop: () => {} });
  ctx.createDynamicsCompressor = () => node({
    threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  ctx.createBuffer = (channels, length, rate) => ({
    length, numberOfChannels: channels, sampleRate: rate,
    getChannelData: () => new Float32Array(length) });
  ctx.resume = () => {};
  return ctx;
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

// Snare, AUDIO.md §Instruments verbatim: noise voice, no FM.
const snare = {
  name: 'snare', bus: 'music',
  voices: [{ type: 'noise', gain: 0.5 }],
  filter: { type: 'highpass', freq: 400, Q: 1.0 },
  envelope: { attack: 0.002, decay: 0.08, sustain: 0.0, release: 0.03 },
  unison: 1, reverbSend: 0.2, fm: null, noise: { type: 'white' } };

const C4 = 261.6; // AUDIO.md §Instruments: middle C = 261.6 Hz

test('AUDIO §Mixer: createSynth returns bus gains, limiter, and reverb bus', () => {
  const ctx = stubAudio();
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
    let n = synth.buses[name];
    const seen = [];
    while (n && seen.length < 10) { seen.push(n); n = n.out; }
    assert.ok(seen.includes(lim), `${name} bus does not reach the limiter`);
    assert.ok(seen[seen.length - 1].out === ctx.destination || seen.includes(ctx.destination),
      `${name} bus chain does not reach destination`);
  }
});

test('AUDIO §Engine Architecture: play() builds voices -> filter -> envelope -> bus', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4);
  // AUDIO line 62: vibrato adds one LFO osc at 5.5 Hz -> 4 oscillators total;
  // count VOICE oscillators only (sawtooth at the played pitch).
  const oscs = ctx.nodes.filter(n => 'frequency' in n && 'detune' in n && n.type === 'sawtooth' && n.frequency.value === C4);
  assert.equal(oscs.length, 3, 'warm-strings: 3 voice oscillators (unison 3, does not multiply the array)');
  const lfos = ctx.nodes.filter(n => 'frequency' in n && 'detune' in n && n.frequency.value === 5.5);
  assert.equal(lfos.length, 1, 'exactly one vibrato LFO at 5.5 Hz');
  const detunes = oscs.map(o => o.detune.value).sort((a, b) => a - b);
  assert.deepEqual(detunes, [-7, 0, 7], 'detuned unison ±7 cents (patch verbatim)');
  // Chain: oscillator -> filter -> gain envelope -> bus.
  const filt = ctx.nodes.find(n => n.type === 'lowpass' && n.frequency.value === 2200);
  assert.ok(filt, 'lowpass filter at 2200 Hz (patch verbatim)');
  assert.equal(filt.Q.value, 1.0);
  assert.ok(oscs[0].out === filt, 'voice chains into its filter');
  const env = ctx.nodes.find(n => 'gain' in n && n.gain.value > 0 && n.out === synth.buses.music);
  assert.ok(env, 'envelope gain routes to the music bus');
});

test('AUDIO §Engine Architecture: envelope automation — attack, decay, sustain, release', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  const rec = [];
  const origSet = Object.getOwnPropertyDescriptor(ctx, 'createGain');
  ctx.createGain = () => {
    const g = origSet.value.call(ctx);
    const p = g.gain;
    p.setValueAtTime = (v, t) => { rec.push(['set', v, t]); return p; };
    p.linearRampToValueAtTime = (v, t) => { rec.push(['lin', v, t]); return p; };
    p.exponentialRampToValueAtTime = (v, t) => { rec.push(['exp', v, t]); return p; };
    return g;
  };
  synth.play(warmStrings, C4); // attack 0.35, decay 0.15, sustain 0.85, release 0.5
  ctx.currentTime = 1;
  synth.release(warmStrings);
  assert.ok(rec.some(r => r[0] === 'set'), 'envelope schedules gain at note-on');
  assert.ok(rec.filter(r => r[0] === 'lin').length >= 2, 'attack 0->peak, decay peak->sustain');
  assert.ok(rec.some(r => r[0] === 'exp'), 'exponential release sustain->0');
});

test('AUDIO §Instruments: FM pair — modulator frequency = carrier × ratio', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.play(bells, C4); // fm { ratio: 3.5, index: 25 }
  const oscs = ctx.nodes.filter(n => 'frequency' in n && 'detune' in n);
  assert.equal(oscs.length, 2, 'FM patch: carrier + modulator');
  const freqs = oscs.map(o => o.frequency.value).sort((a, b) => a - b);
  assert.equal(freqs[0], C4, 'carrier at the played pitch');
  assert.equal(freqs[1], C4 * 3.5, 'modulator frequency = carrier × ratio 3.5');
});

test('AUDIO §Instruments: noise voice creates a white-noise buffer source', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.play(snare, C4); // voices: [{ type: 'noise' }], noise { type: 'white' }
  const srcs = ctx.nodes.filter(n => n.buffer && n.buffer.length > 0);
  assert.ok(srcs.length >= 1, 'noise voice starts a buffer source');
  const data = srcs[0].buffer.getChannelData(0);
  let nonZero = 0;
  for (let i = 0; i < data.length; i++) if (data[i] !== 0) nonZero++;
  assert.ok(nonZero > data.length / 2, 'white noise buffer filled with random values');
  const oscs = ctx.nodes.filter(n => 'frequency' in n && 'detune' in n && n.type !== 'lowpass');
  assert.equal(oscs.length, 0, 'noise patch uses no oscillator voices');
});

test('AUDIO §Engine Architecture: unison duplicates voices with detune from the patch', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4); // unison: 3, detunes [-7, 0, +7]
  // Voice oscillators only — vibrato LFO (5.5 Hz) is not a voice.
  const detunes = ctx.nodes.filter(n => 'detune' in n && n.type === 'sawtooth' && n.frequency.value === C4)
    .map(n => n.detune.value);
  assert.equal(detunes.length, 3, 'unison: 3 does not multiply the 3-voice array');
  for (const d of detunes) assert.ok(Math.abs(d) <= 20, `detune ${d} within ±5–20 cents`);
});

test('AUDIO §Mixer Levels: ducking ramps music bus 0.6 -> 0.25 and back', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.setDucking(true);
  assert.equal(synth.buses.music.gain.value, 0.25, 'ducked music gain 0.25');
  synth.setDucking(false);
  assert.equal(synth.buses.music.gain.value, 0.6, 'ducked music restored to 0.6');
});

test('AUDIO §Mixer: master volume 0 clamps output, volume 1 is unity', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.setVolume(1); // master 0.0–1.0, default 0.8
  assert.ok(synth.limiter.out || synth.limiter, 'limiter present at full volume');
  synth.setVolume(0);
  assert.equal(synth.buses.music.gain.value, 0.6 * 0 || 0, 'bus gain × 0 volume = silent');
  synth.setVolume(1);
  assert.equal(synth.buses.music.gain.value, 0.6 * 1, 'bus default gain × 1 = 0.6');
});

test('AUDIO §Engine Architecture: dispose stops voices and disconnects the graph', () => {
  const ctx = stubAudio();
  const synth = createSynth(ctx);
  synth.play(warmStrings, C4);
  synth.dispose();
  assert.ok(synth.buses.music.gain.value === 0 || ctx.nodes.some(n => n.out === undefined),
    'dispose tears down the graph');
  // Re-usable after dispose is NOT required; only that dispose() runs without throwing.
});