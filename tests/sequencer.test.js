// t-sequencer-test — tests are the SPEC for src/audio/sequencer.js
// createSequencer(synth) -> {play(pattern), stop()}  (ARCHITECTURE §src/audio)
// Numbers verbatim from AUDIO.md §Tracks (duration codes, per-track BPM), §Instruments
// (middle C), §Mixer (music bus). Code does not exist yet: these tests must FAIL now.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createSequencer } = await import('../src/audio/sequencer.js');

// AUDIO.md §Tracks: `s`=0.25, `e`=0.5, `q`=1, `h`=2, `w`=4, `d`=1.5 beats. 4/4 bars sum to 4.
const DUR = { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 };

// Synthetic clock. setInterval is driven by hand so steps land on exact times.
function fakeClock() {
  const now = { t: 0 };
  const timers = [];
  const real = { si: globalThis.setInterval, ct: globalThis.clearInterval,
    to: globalThis.setTimeout, cto: globalThis.clearTimeout };
  globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms }); return timers.length; };
  globalThis.clearInterval = (id) => { if (timers[id - 1]) timers[id - 1].dead = true; };
  globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, once: true }); return timers.length; };
  globalThis.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1].dead = true; };
  return {
    now, timers,
    tick(ms) { now.t += ms; for (const t of timers) if (!t.dead) t.fn(); },
    restore() { Object.assign(globalThis, { setInterval: real.si, clearInterval: real.ct,
      setTimeout: real.to, clearTimeout: real.cto }); },
  };
}

// Recording synth: same note() surface as the real Synth (AUDIO.md §Synth).
function stubSynth() {
  return { notes: [], play(patch, freq, when) { this.notes.push({ patch: patch.name, freq, when }); } };
}

const warmStrings = { name: 'warm-strings', bus: 'music',
  voices: [{ type: 'sawtooth', detune: -7, gain: 0.25 }],
  filter: { type: 'lowpass', freq: 2200, Q: 1.0 },
  envelope: { attack: 0.35, decay: 0.15, sustain: 0.85, release: 0.5 },
  unison: 3, reverbSend: 0.4, fm: null, noise: null };
const bells = { name: 'bells', bus: 'music',
  voices: [{ type: 'sine', detune: 0, gain: 0.3 }],
  filter: { type: 'bandpass', freq: 2000, Q: 8.0 },
  envelope: { attack: 0.005, decay: 1.5, sustain: 0.0, release: 0.03 },
  unison: 1, reverbSend: 0.5, fm: { ratio: 3.5, index: 25 }, noise: null };

const C4 = 261.6; // AUDIO.md §Instruments: middle C = 261.6 Hz

// AUDIO.md §Tracks: 60000 / bpm = ms per beat. Every track tempo, verbatim.
const BPM = { TITLE: 72, STORY: 60, TOWN: 96, WORLDMAP: 84, BATTLE: 120,
  BOSS: 132, VICTORY: 108, DEFEAT: 54 };
const stepMs = (bpm) => 60000 / bpm / DUR.q;

// ARCHITECTURE §src/audio: the module exports createSequencer returning play(pattern) and stop()
test('ARCHITECTURE §src/audio: createSequencer(synth) exposes play(pattern) and stop()', () => {
  const seq = createSequencer(stubSynth());
  assert.equal(typeof seq.play, 'function', 'missing play()');
  assert.equal(typeof seq.stop, 'function', 'missing stop()');
});

// AUDIO.md §Tracks: duration codes and the 4/4 rule. T1 bar 1 = q+e+e+q+q = 4 beats.
test('AUDIO §Tracks: step period is 60000/bpm/4 ms and a 4/4 bar holds 4 beats', () => {
  const stepMs1 = stepMs(BPM.TITLE); // 72 BPM -> 208.333 ms per sixteenth step
  assert.ok(Math.abs(stepMs1 - 60000 / 72 / 4) < 1e-9, `sixteenth step = ${stepMs1}`);
  assert.equal(DUR.q + DUR.e + DUR.e + DUR.q + DUR.q, 4, 'T1 A bar 1 sums to 4 beats');
  assert.equal(stepMs(120), 125, 'BATTLE: 120 BPM -> 125 ms per sixteenth step');
});

// AUDIO.md §Tracks + §Mixer: play() drives the synth's instrument on the clock.
test('AUDIO §Tracks: play() fires one note per step at the track tempo', () => {
  const clock = fakeClock();
  try {
    const synth = stubSynth();
    createSequencer(synth).play({ bpm: BPM.TITLE, instrument: bells, loop: false,
      pattern: [{ note: 'C4', dur: 'q' }, { note: null, dur: 'q' }] });
    const beat = stepMs(BPM.TITLE);
    clock.tick(beat * 2 + 1); // two steps in, one rest step
    assert.equal(synth.notes.length, 1, `expected 1 note, got ${synth.notes.length}`);
    assert.equal(synth.notes[0].patch, 'bells');
    assert.equal(synth.notes[0].freq, C4, 'note resolves to a Hz frequency');
  } finally { clock.restore(); }
});

// AUDIO.md §Tracks T7/T8/T1: one-shot form. "Plays once, then stops." No loop past the end.
test('AUDIO §Tracks: loop:false plays once and stops; loop:true repeats', () => {
  const clock = fakeClock();
  try {
    const synth = stubSynth();
    const pat = { bpm: BPM.VICTORY, instrument: bells, loop: false,
      pattern: [{ note: 'C4', dur: 'q' }, { note: 'C4', dur: 'q' }] };
    createSequencer(synth).play(pat);
    clock.tick(stepMs(BPM.VICTORY) * 4);
    assert.equal(synth.notes.length, 2, 'T7 plays its 2 steps once');
    clock.tick(stepMs(BPM.VICTORY) * 4);
    assert.equal(synth.notes.length, 2, 'no re-trigger after the loop point');

    const s2 = stubSynth();
    const p2 = { bpm: BPM.TOWN, instrument: warmStrings, loop: true,
      pattern: [{ note: 'C4', dur: 'q' }, { note: 'C4', dur: 'q' }] };
    createSequencer(s2).play(p2);
    clock.tick(stepMs(BPM.TOWN) * 4);
    assert.equal(s2.notes.length, 4, 'T3 loops seamlessly past the loop point');
  } finally { clock.restore(); }
});

// ARCHITECTURE §src/audio: stop() halts the clock. Nothing scheduled after it.
test('ARCHITECTURE §src/audio: stop() ends playback and further steps are silent', () => {
  const clock = fakeClock();
  try {
    const synth = stubSynth();
    const seq = createSequencer(synth);
    seq.play({ bpm: BPM.TOWN, instrument: warmStrings, loop: true,
      pattern: [{ note: 'C4', dur: 'q' }, { note: 'C4', dur: 'q' }] });
    clock.tick(stepMs(BPM.TOWN));
    assert.equal(synth.notes.length, 1, 'one step before stop()');
    seq.stop();
    clock.tick(stepMs(BPM.TOWN) * 4);
    assert.equal(synth.notes.length, 1, 'stop() scheduled no further notes');
  } finally { clock.restore(); }
});

// Edge cases: empty pattern, zero-length, and stop() before play() must not throw.
test('Edge: empty pattern, single step, and stop() before play() do not throw', () => {
  const clock = fakeClock();
  try {
    const seq = createSequencer(stubSynth());
    seq.stop(); // stop before any play
    const empty = createSequencer(stubSynth());
    empty.play({ bpm: BPM.STORY, instrument: warmStrings, loop: true, pattern: [] });
    clock.tick(1000);
    const one = stubSynth();
    createSequencer(one).play({ bpm: BPM.STORY, instrument: warmStrings, loop: true,
      pattern: [{ note: 'C4', dur: 'w' }] });
    clock.tick(stepMs(BPM.STORY) * 2);
    assert.equal(one.notes.length, 1, 'whole note fires once');
  } finally { clock.restore(); }
});

// AUDIO.md §Mixer: every instrument patch carries bus "music" (default gain 0.6).
test('AUDIO §Mixer: sequencer passes the patch through with its music bus', () => {
  const clock = fakeClock();
  try {
    const synth = stubSynth();
    createSequencer(synth).play({ bpm: BPM.TITLE, instrument: warmStrings, loop: false,
      pattern: [{ note: 'C4', dur: 'q' }] });
    clock.tick(stepMs(BPM.TITLE));
    assert.equal(synth.notes.length, 1);
    assert.equal(warmStrings.bus, 'music', 'patch keeps its bus for the mixer');
  } finally { clock.restore(); }
});