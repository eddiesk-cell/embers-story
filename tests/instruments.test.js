import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INSTRUMENTS, get } from '../src/audio/instruments.js';

// AUDIO.md §Instrument Data Structure + §Instruments: 14 instruments, plain data.

test('AUDIO §Instruments: exactly the 14 instruments, no extras', () => {
  const names = INSTRUMENTS.map((i) => i.name);
  assert.equal(names.length, 14);
  for (const n of ['warm-strings', 'cello-low-strings', 'soft-horn', 'pizzicato',
    'flute', 'harp', 'brass-stab', 'choir-ah', 'timpani', 'snare', 'cymbal',
    'bells', 'lute', 'low-drone']) {
    assert.ok(names.includes(n), `missing ${n}`);
  }
});

test('AUDIO §Instrument Data Structure: every patch has required keys and bus music', () => {
  for (const inst of INSTRUMENTS) {
    assert.equal(typeof inst.name, 'string');
    assert.equal(inst.bus, 'music');
    assert.ok(Array.isArray(inst.voices) && inst.voices.length > 0);
    assert.ok((inst.filter && typeof inst.filter.freq === 'number') || Array.isArray(inst.formants));
    assert.ok(inst.envelope, `envelope for ${inst.name}`);
    assert.equal(typeof inst.unison, 'number');
    assert.equal(typeof inst.reverbSend, 'number');
  }
});

test('AUDIO §Warm Strings Pad: detune -7/0/7, lowpass 2200 Q1.0, unison 3', () => {
  const s = get('warm-strings');
  assert.deepEqual(s.voices.map((v) => v.detune), [-7, 0, 7]);
  assert.equal(s.voices[0].gain, 0.25);
  assert.deepEqual(s.filter, { type: 'lowpass', freq: 2200, Q: 1.0 });
  assert.equal(s.unison, 3);
  assert.deepEqual(s.envelope, { attack: 0.35, decay: 0.15, sustain: 0.85, release: 0.5 });
  assert.equal(s.reverbSend, 0.4);
  assert.deepEqual(s.vibrato, { rate: 5.5, depth: 8 });
  assert.equal(s.fm, null);
  assert.equal(s.noise, null);
});

test('AUDIO §Instruments vibrato rule: strings/flute/choir only, LFO 5.5Hz', () => {
  for (const n of ['warm-strings', 'cello-low-strings', 'flute', 'choir-ah']) {
    assert.deepEqual(get(n).vibrato, { rate: 5.5, depth: n === 'soft-horn' ? 6 : 8 }, n);
  }
  // soft-horn is a horn, not strings — depth 6 per §Soft Horn Pad
  assert.deepEqual(get('soft-horn').vibrato, { rate: 5.5, depth: 6 });
  for (const n of ['pizzicato', 'harp', 'brass-stab', 'timpani', 'bells', 'lute', 'low-drone', 'snare', 'cymbal']) {
    assert.ok(get(n).vibrato === undefined || get(n).vibrato === null, `${n} has no vibrato`);
  }
});

test('AUDIO §Choir "Ah": three bandpass formants at 730/1090/2440 Hz', () => {
  const c = get('choir-ah');
  assert.equal(c.formants.length, 3);
  assert.deepEqual(c.formants.map((f) => f.freq), [730, 1090, 2440]);
  assert.deepEqual(c.formants.map((f) => f.Q), [4.0, 5.0, 6.0]);
  assert.equal(c.reverbSend, 0.5);
});

test('AUDIO §Snare: noise voice with white-noise source, highpass 400Hz', () => {
  const sn = get('snare');
  assert.deepEqual(sn.noise, { type: 'white' });
  assert.equal(sn.voices[0].type, 'noise');
  assert.deepEqual(sn.filter, { type: 'highpass', freq: 400, Q: 1.0 });
});

test('AUDIO §Bells: FM ratio 3.5 index 25; §Timpani: ratio 1.5 index 20', () => {
  assert.deepEqual(get('bells').fm, { ratio: 3.5, index: 25 });
  assert.deepEqual(get('timpani').fm, { ratio: 1.5, index: 20 });
  assert.deepEqual(get('flute').fm, { ratio: 2.0, index: 8 });
  assert.equal(get('pizzicato').fm, null); // edge: non-FM instrument
});

test('AUDIO §Unison: pads unison>1 with multi-voice arrays; single-voice unison 1', () => {
  assert.equal(get('warm-strings').unison, 3);
  assert.equal(get('soft-horn').unison, 2);
  assert.equal(get('soft-horn').voices.length, 2);
  for (const n of ['pizzicato', 'harp', 'timpani', 'snare', 'cymbal', 'bells', 'lute']) {
    assert.equal(get(n).unison, 1);
  }
});

test('get(): unknown name is null (edge), unknown empty string is null', () => {
  assert.ok(get('no-such-instrument') === null || get('no-such-instrument') === undefined);
  assert.ok(get('') === null || get('') === undefined);
});

test('get() returns the same object shape as INSTRUMENTS entry', () => {
  assert.deepEqual(get('cello-low-strings'), INSTRUMENTS.find((i) => i.name === 'cello-low-strings'));
  assert.equal(get('cello-low-strings').filter.freq, 800);
  assert.equal(get('cello-low-strings').unison, 3);
});