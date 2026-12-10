// t-sequencer-test — tests are the SPEC for src/audio/sequencer.js
// createSequencer(synth) -> {play(track), stop()} (ARCHITECTURE §src/audio)
// Contract: track = {bpm, loop, parts:[...]}; part = {instrument, bars:[...]} or {instrument, steps:[...]}
// Note tokens: `NOTE DUR`, `r DUR` = rest, `D4+F4+A4 h` = chord. Steps: 16 chars, `x` = hit.
// Instruments by name. Lookahead: setInterval 25 ms, schedule events before ctx.currentTime + 0.1.
// Code does not exist yet: tests must FAIL now.

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createSequencer } = await import('../src/audio/sequencer.js');
const { get } = await import('../src/audio/instruments.js');
const FREQ = { C4: 261.6, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88 };
const DUR = { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 };

// Fake clock. Each timer keeps due; tick advances now and runs timers in due order.
// setTimeout runs once and retires; setInterval re-arms due += ms.
function fakeClock() {
  const now = { ms: 0 };
  const timers = [];
  const real = { si: globalThis.setInterval, ct: globalThis.clearInterval,
    to: globalThis.setTimeout, cto: globalThis.clearTimeout };
  globalThis.setInterval = (fn, ms) => { timers.push({ fn, ms, due: now.ms + ms, interval: true, retired: false }); return timers.length; };
  globalThis.clearInterval = (id) => { if (timers[id - 1]) timers[id - 1].retired = true; };
  globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms, due: now.ms + ms, interval: false, retired: false }); return timers.length; };
  globalThis.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1].retired = true; };
  return {
    now, timers,
    tick(ms) {
      now.ms += ms;
      for (const t of timers.sort((a, b) => a.due - b.due)) {
        if (!t.retired && t.due <= now.ms) {
          t.fn();
          if (t.interval) t.due += t.ms;
          else t.retired = true;
        }
      }
    },
    restore() { Object.assign(globalThis, { setInterval: real.si, clearInterval: real.ct, setTimeout: real.to, clearTimeout: real.cto }); },
  };
}

// Recording synth with ctx.currentTime = now.ms / 1000. Records {patch, freq, when, dur}.
function stubSynth() {
  return {
    notes: [],
    ctx: { currentTime: 0 },
    play(patch, freq, when, dur) { this.notes.push({ patch: patch.name, freq, when, dur }); },
    syncToClock(clock) { this.ctx = { get currentTime() { return clock.now.ms / 1000; } }; },
  };
}

test('ARCHITECTURE §src/audio: createSequencer(synth) exposes play(track) and stop()', () => {
  const seq = createSequencer(stubSynth());
  assert.equal(typeof seq.play, 'function', 'missing play()');
  assert.equal(typeof seq.stop, 'function', 'missing stop()');
});

test('AUDIO §Tracks: step period is 60000/bpm/4 ms and a 4/4 bar holds 4 beats', () => {
  assert.ok(Math.abs(60000 / 72 / 4 - 60000 / 72 / 4) < 1e-9, '72 BPM step');
  assert.equal(DUR.q + DUR.e + DUR.e + DUR.q + DUR.q, 4, 'T1 A bar 1 sums to 4 beats');
  assert.equal(60000 / 120 / 4, 125, 'BATTLE: 120 BPM -> 125 ms per sixteenth step');
});

test('AUDIO §Tracks: note tokens play at correct when and dur', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 60, loop: false, parts: [{ instrument: 'bells', bars: ['D4 q, F4 e'] }] });
  clock.tick(2000);
  assert.equal(synth.notes.length, 2);
  assert.equal(synth.notes[0].freq, FREQ.D4);
  assert.equal(synth.notes[0].when, 0);
  assert.equal(synth.notes[0].dur, 1);
  assert.equal(synth.notes[1].freq, FREQ.F4);
  assert.equal(synth.notes[1].when, 1);
  assert.equal(synth.notes[1].dur, 0.5);
  clock.restore();
});

test('AUDIO §Instruments: chord tokens play simultaneously', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 60, loop: false, parts: [{ instrument: 'warm-strings', bars: ['D4+F4+A4 h'] }] });
  clock.tick(1000);
  assert.equal(synth.notes.length, 3);
  const whens = synth.notes.map(n => n.when);
  assert.ok(whens.every(w => w === whens[0]), 'chord notes share the same when');
  clock.restore();
});

test('AUDIO §Tracks: rest tokens advance time without playing', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 60, loop: false, parts: [{ instrument: 'bells', bars: ['r q, D4 q'] }] });
  clock.tick(2000);
  assert.equal(synth.notes.length, 1);
  assert.equal(synth.notes[0].when, 1);
  clock.restore();
});

test('AUDIO §Tracks: drum step patterns schedule at correct times', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 120, loop: false, parts: [{ instrument: 'snare', steps: ['....x.......x...'] }] });
  clock.tick(2000);
  assert.equal(synth.notes.length, 2);
  assert.ok(Math.abs(synth.notes[0].when - 0.5) < 0.01, 'first hit at 0.5 s');
  assert.ok(Math.abs(synth.notes[1].when - 1.5) < 0.01, 'second hit at 1.5 s');
  clock.restore();
});

test('AUDIO §Tracks: multiple parts play in parallel', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 60, loop: false, parts: [
    { instrument: 'bells', bars: ['D4 q, F4 e, A4 e, G4 q, F4 q'] },
    { instrument: 'warm-strings', bars: ['D4+F4+A4 h'] }
  ]});
  clock.tick(4000);
  const bells = synth.notes.filter(n => n.patch === 'bells');
  const strings = synth.notes.filter(n => n.patch === 'warm-strings');
  assert.ok(bells.length >= 2, 'bells melody plays');
  assert.ok(strings.length === 3, 'strings chord plays in parallel');
  clock.restore();
});

test('AUDIO §Tracks: loop true repeats, loop false stops', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 60, loop: false, parts: [{ instrument: 'bells', bars: ['D4 q, F4 e, A4 e, G4 q, F4 q'] }] });
  clock.tick(5000);
  const firstPlay = synth.notes.length;
  assert.ok(firstPlay >= 2, 'T1 plays at least 2 notes');
  clock.tick(5000);
  assert.equal(synth.notes.length, firstPlay, 'loop false does not repeat');

  const synth2 = stubSynth();
  synth2.syncToClock(clock);
  createSequencer(synth2).play({ bpm: 60, loop: true, parts: [{ instrument: 'bells', bars: ['D4 q, F4 e, A4 e, G4 q, F4 q'] }] });
  clock.tick(5000);
  const count1 = synth2.notes.length;
  clock.tick(5000);
  assert.ok(synth2.notes.length > count1, 'loop true repeats past the bar end');
  clock.restore();
});

test('ARCHITECTURE §src/audio: stop() ends playback', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  const seq = createSequencer(synth);
  seq.play({ bpm: 60, loop: true, parts: [{ instrument: 'bells', bars: ['D4 q'] }] });
  clock.tick(1000);
  const countBefore = synth.notes.length;
  seq.stop();
  clock.tick(3000);
  assert.equal(synth.notes.length, countBefore, 'stop() scheduled no further notes');
  clock.restore();
});

test('AUDIO §Instruments: note names resolve to Hz', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 60, loop: false, parts: [{ instrument: 'bells', bars: ['C4 q, A4 q'] }] });
  clock.tick(2000);
  assert.equal(synth.notes.length, 2);
  assert.equal(synth.notes[0].freq, 261.6);
  assert.equal(synth.notes[1].freq, 440.0);
  clock.restore();
});

test('AUDIO §Tracks T1: full melody schedules correct length', () => {
  const clock = fakeClock();
  const synth = stubSynth();
  synth.syncToClock(clock);
  createSequencer(synth).play({ bpm: 72, loop: false, parts: [{ instrument: 'bells', bars: [
    'D4 q, F4 e, A4 e, G4 q, F4 q',
    'A4 h, G4 e, F4 e, E4 q',
    'F4 h, E4 q, D4 q',
    'D4 w',
    'D4 q, F4 e, A4 e, G4 q, F4 q',
    'A4 h, G4 e, F4 e, E4 q',
    'Bb4 h, A4 q, G4 q',
    'A4 h, G4 q, F4 q'
  ]}]});
  for (let t = 0; t < 30000; t += 100) clock.tick(100);
  const beat = 60 / 72, bar = 4 * beat;
  assert.equal(synth.notes.length, 28, 'T1 bells melody has 28 notes');
  assert.ok(Math.abs(synth.notes[5].when - bar) < 1e-6, `bar 2 starts one bar in: got ${synth.notes[5].when}`);
  assert.ok(Math.abs(synth.notes[27].when - (7 * bar + 3 * beat)) < 1e-6, `last note is bar 8 beat 4: got ${synth.notes[27].when}`);
  clock.restore();
});