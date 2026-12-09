import { test } from 'node:test';
import assert from 'node:assert/strict';

// src/audio/sfx.js — one-shot SFX: hits, UI, footsteps (ARCHITECTURE.md §src/audio/).
// Exports: sfx(name) — play one named effect; names() -> string[] — all names.
// Every sound is synthesized by code (AUDIO.md §SFX): the table has 36 rows
// (32 SFX + 4 ambience beds) with buses ui or sfx.
// The module does not exist yet; these tests are the spec. They must FAIL now.

// ---- WebAudio stub that RECORDS the nodes it creates (AUDIO §Engine Architecture) ----
// One shared log per sfx() call so shape tests can inspect exactly what was built.
let log = [];
function stubAudioContext() {
  const param = (v) => ({ value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (extra = {}) => {
    const n = {
      connect: () => {}, disconnect: () => {}, start: () => {}, stop: () => {},
      gain: param(1), frequency: param(440), detune: param(0), Q: param(1),
      type: 'sine', buffer: null, onended: null,
      _kind: extra.kind || 'node',
    };
    log.push({ kind: n._kind, type: n.type, frequency: n.frequency.value, gain: n.gain.value, Q: n.Q.value, buffer: n.buffer, filterType: n.filterType });
    return n;
  };
  globalThis.AudioContext = class {
    constructor() { this.destination = node({ kind: 'dest' }); this.state = 'running'; this.currentTime = 0; }
    resume() { return Promise.resolve(); }
    createOscillator() { const n = node({ kind: 'osc' }); n.frequency = param(440); n.detune = param(0); return n; }
    createGain() { const n = node({ kind: 'gain' }); n.gain = param(1); return n; }
    createBiquadFilter() { const n = node({ kind: 'filter' }); n.filterType = 'lowpass'; n.frequency = param(350); n.Q = param(1); return n; }
    createBufferSource() { const n = node({ kind: 'bufsrc' }); return n; }
    createDynamicsCompressor() { return node({ kind: 'comp' }); }
    createConvolver() { return node({ kind: 'conv' }); }
    createDelay() { return node({ kind: 'delay' }); }
    createBuffer(ch, len) { return { length: len, numberOfChannels: ch, copyToChannel() {}, getChannelData: () => new Float32Array(len) }; }
  };
}
stubAudioContext();

const mod = await import('../src/audio/sfx.js');
const { sfx, names } = mod;

// AUDIO §SFX + §Ambience Beds: every row name, verbatim. 36 total.
const EXPECTED = [
  'Cursor move', 'Confirm', 'Cancel', 'Error', 'Menu open',
  'Grass', 'Stone', 'Wood', 'Sword swing', 'Sword hit',
  'Arrow loose', 'Arrow hit', 'Staff hit', 'Fire', 'Ice',
  'Bolt', 'Heal', 'Holy', 'Dark', 'Poison tick',
  'Status cure', 'Level up', 'KO', 'Revive', 'Critical hit',
  'Block', 'Miss', 'Chest open', 'Coin', 'Recruit joins',
  'Spell charge loop', 'Turn start chime',
  'Wind', 'River', 'Crackling fire', 'Night insects',
];

test('AUDIO §SFX+Beds: names() returns the full table — 36 entries, string[]', () => {
  const n = names();
  assert.ok(Array.isArray(n), 'names() must be an array');
  assert.equal(n.length, 36, `expected 36 names, got ${n.length}`);
  assert.ok(n.every((x) => typeof x === 'string'), 'all entries must be strings');
});

test('AUDIO §SFX+Beds: names() contains every table name verbatim (set equality)', () => {
  assert.deepEqual([...names()].sort(), [...EXPECTED].sort());
});

test('AUDIO §SFX: no duplicate names (ties: unique keys)', () => {
  const n = names();
  assert.equal(new Set(n).size, n.length, 'duplicate SFX name found');
});

test('AUDIO §SFX: sfx(name) is a function for every name in the table', () => {
  assert.equal(typeof sfx, 'function');
  for (const name of EXPECTED) {
    assert.doesNotThrow(() => sfx(name), `sfx(${JSON.stringify(name)}) threw`);
  }
});

test('AUDIO §SFX: sfx() on an unknown name does not throw (edge: empty/garbage input)', () => {
  for (const bad of ['', 'no-such-effect', 'SWORD HIT', 'Confirm ', '42']) {
    assert.doesNotThrow(() => sfx(bad), `sfx(${JSON.stringify(bad)}) threw on unknown name`);
  }
});

test('AUDIO §SFX: sfx() is safe to call twice with the same name (edge: repeat taps)', () => {
  for (let i = 0; i < 3; i++) {
    assert.doesNotThrow(() => { sfx('Sword hit'); sfx('Confirm'); }, 'repeat call threw');
  }
});

// ---- shape tests: record the nodes built for one sfx() call ----
const play = (name) => { log = []; sfx(name); return log; };
const oscs = (l) => l.filter((n) => n.kind === 'osc');
const filters = (l) => l.filter((n) => n.kind === 'filter');

test('AUDIO §SFX Cursor move: 1 sine @800Hz, lowpass 2000Hz, ~30ms (ui bus)', () => {
  const l = play('Cursor move');
  const o = oscs(l);
  assert.equal(o.length, 1, `expected 1 oscillator, got ${o.length}`);
  assert.equal(o[0].type, 'sine');
  assert.equal(o[0].frequency, 800);
  const f = filters(l).find((x) => x.filterType === 'lowpass');
  assert.ok(f, 'no lowpass filter found');
  assert.equal(f.frequency, 2000);
  assert.equal(f.Q, 1);
});

test('AUDIO §SFX Sword hit: FM pair carrier 200Hz ratio 1.41 + brown-noise lowpass 200Hz', () => {
  const l = play('Sword hit');
  const o = oscs(l);
  assert.ok(o.length >= 2, `expected FM pair (>=2 oscillators), got ${o.length}`);
  const carrier = o.find((x) => x.frequency === 200);
  const mod = o.find((x) => x.frequency === 282); // 200 * 1.41 = 282 (AUDIO table)
  assert.ok(carrier, 'no carrier oscillator @200Hz');
  assert.ok(mod, `no modulator @282Hz (ratio 1.41 x 200Hz)`);
  const brown = l.some((n) => n.kind === 'bufsrc' || n.buffer !== null);
  assert.ok(brown, 'no brown-noise layer found');
  const f = filters(l).find((x) => x.filterType === 'lowpass' && x.frequency === 200);
  assert.ok(f, 'no lowpass @200Hz for noise thump');
  assert.equal(f.Q, 2);
});

test('AUDIO §SFX Heal: rising sine arpeggio C5->E5->G5 (523, 659, 784Hz)', () => {
  const l = play('Heal');
  const freqs = oscs(l).map((x) => x.frequency);
  for (const hz of [523, 659, 784]) {
    assert.ok(freqs.includes(hz), `missing sine note ${hz}Hz (arpeggio ${JSON.stringify(freqs)})`);
  }
  const sines = oscs(l).filter((x) => x.type === 'sine');
  assert.ok(sines.length >= 3, `expected >=3 sine notes, got ${sines.length}`);
});

test('AUDIO §SFX Critical hit: sawtooth 200Hz -> bandpass 1000Hz Q2 + FM layer ratio 1.5', () => {
  const l = play('Critical hit');
  const saw = oscs(l).find((x) => x.type === 'sawtooth' && x.frequency === 200);
  assert.ok(saw, 'no sawtooth @200Hz');
  const bp = filters(l).find((x) => x.filterType === 'bandpass' && x.frequency === 1000);
  assert.ok(bp, 'no bandpass @1000Hz');
  assert.equal(bp.Q, 2);
  const o = oscs(l);
  const carrier = o.find((x) => x.frequency === 400);   // FM carrier
  const mod = o.find((x) => x.frequency === 600);       // 400 * 1.5 = 600 (AUDIO table)
  assert.ok(carrier, 'no FM carrier @400Hz');
  assert.ok(mod, 'no FM modulator @600Hz (ratio 1.5 x 400Hz)');
});