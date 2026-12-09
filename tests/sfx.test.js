import { test } from 'node:test';
import assert from 'node:assert/strict';

// src/audio/sfx.js — one-shot SFX: hits, UI, footsteps (ARCHITECTURE.md §src/audio/).
// Exports: sfx(name) — play one named effect; names() -> string[] — all names.
// Every sound is synthesized by code (AUDIO.md §SFX); the SFX table lists 32 effects
// with buses ui or sfx. No WebAudio in Node: stub AudioContext before import.
// The module does not exist yet; these tests are the spec. They must FAIL now.

// ---- minimal WebAudio stub (AUDIO.md §Engine Architecture nodes used) ----
function stubAudioContext() {
  const node = () => ({
    connect: () => {}, disconnect: () => {},
    start: () => {}, stop: () => {},
    gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
    frequency: { value: 440, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
    detune: { value: 0, setValueAtTime() {} },
    Q: { value: 1, setValueAtTime() {} },
    type: 'sine', buffer: null, onended: null,
  });
  globalThis.AudioContext = class {
    constructor() { this.destination = node(); this.state = 'running'; this.currentTime = 0; }
    resume() { return Promise.resolve(); }
    createOscillator() { return node(); }
    createGain() { return node(); }
    createBiquadFilter() { return node(); }
    createBufferSource() { return node(); }
    createDynamicsCompressor() { return node(); }
    createConvolver() { return node(); }
    createDelay() { return node(); }
    createBuffer(ch, len) { return { length: len, numberOfChannels: ch, copyToChannel() {}, getChannelData: () => new Float32Array(len) }; }
  };
}
stubAudioContext();

const mod = await import('../src/audio/sfx.js');
const { sfx, names } = mod;

// AUDIO.md §SFX: every table row name, verbatim, in order.
const EXPECTED = [
  'Cursor move', 'Confirm', 'Cancel', 'Error', 'Menu open',
  'Grass', 'Stone', 'Wood', 'Sword swing', 'Sword hit',
  'Arrow loose', 'Arrow hit', 'Staff hit', 'Fire', 'Ice',
  'Bolt', 'Heal', 'Holy', 'Dark', 'Poison tick',
  'Status cure', 'Level up', 'KO', 'Revive', 'Critical hit',
  'Block', 'Miss', 'Chest open', 'Coin', 'Recruit joins',
  'Spell charge loop', 'Turn start chime',
];

test('AUDIO §SFX: names() returns the full table — 32 entries, string[]', () => {
  const n = names();
  assert.ok(Array.isArray(n), 'names() must be an array');
  assert.equal(n.length, 32, `expected 32 names, got ${n.length}`);
  assert.ok(n.every((x) => typeof x === 'string'), 'all entries must be strings');
});

test('AUDIO §SFX: names() contains every table name verbatim (set equality)', () => {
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

test('AUDIO §Buses: names() covers the ui bus and the sfx bus effects', () => {
  const n = new Set(names());
  // ui bus rows (AUDIO §Buses: ui = menu/cursor; sfx = combat/environmental)
  for (const ui of ['Cursor move', 'Confirm', 'Cancel', 'Error', 'Menu open', 'Turn start chime']) {
    assert.ok(n.has(ui), `ui-bus SFX missing: ${ui}`);
  }
  for (const hit of ['Sword hit', 'Critical hit', 'Arrow hit', 'Block', 'Miss']) {
    assert.ok(n.has(hit), `sfx-bus hit missing: ${hit}`);
  }
});