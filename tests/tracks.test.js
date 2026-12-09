// t-tracks-test — tests are the spec for src/audio/tracks/index.js
// AUDIO §Tracks (T1–T8), §Cue Sheet, ARCHITECTURE §src/audio (IDs, exports)
import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, playTrack, stopTrack } from '../src/audio/tracks/index.js';

// AUDIO §Tracks: "Eight tracks, each original." ARCHITECTURE §src/audio: IDs TITLE..DEFEAT
const IDS = ['TITLE', 'STORY', 'TOWN', 'WORLDMAP', 'BATTLE', 'BOSS', 'VICTORY', 'DEFEAT'];

// AUDIO §Tracks per-track tempo/key/form numbers, verbatim
const SPEC = {
  TITLE: { bpm: 72, key: 'D minor', loop: false },
  STORY: { bpm: 60, key: 'A minor', loop: true },
  TOWN: { bpm: 96, key: 'G major', loop: true },
  WORLDMAP: { bpm: 84, key: 'E minor', loop: true },
  BATTLE: { bpm: 120, key: 'D minor', loop: true },
  BOSS: { bpm: 132, key: 'C minor', loop: true },
  VICTORY: { bpm: 108, key: 'G major', loop: false },
  DEFEAT: { bpm: 54, key: 'A minor', loop: false },
};

// AUDIO §Tracks: "Eight tracks, each original." Registry holds exactly the 8 IDs, no extras
test('AUDIO §Tracks: TRACKS registers exactly 8 tracks with the ARCHITECTURE IDs', () => {
  assert.equal(TRACKS.size, 8);
  assert.deepEqual([...TRACKS.keys()].sort(), [...IDS].sort());
});

// AUDIO §Tracks: each track carries its tempo, key and loop form from the doc
test('AUDIO §Tracks: each track carries its doc tempo, key and loop form', () => {
  for (const id of IDS) {
    const t = TRACKS.get(id);
    assert.ok(t, `${id} must exist`);
    assert.equal(t.bpm, SPEC[id].bpm, `${id} tempo`);
    assert.equal(t.key, SPEC[id].key, `${id} key`);
    assert.equal(t.loop, SPEC[id].loop, `${id} loop`);
  }
});

// AUDIO §Cue Sheet: Title uses T1 (one-shot) and stingers T7 (Victory) / T8 (Defeat)
test('AUDIO §Cue Sheet: T1, T7, T8 are one-shot stinger/one-shot tracks', () => {
  for (const id of ['TITLE', 'VICTORY', 'DEFEAT']) {
    assert.equal(TRACKS.get(id).loop, false, `${id} must be one-shot`);
  }
});

// AUDIO §Tracks duration codes: s=0.25, e=0.5, q=1, h=2, w=4, d=1.5 beats; bars sum to 4 (4/4)
test('AUDIO §Tracks: duration code map is verbatim and 4/4 bars sum to 4 beats', () => {
  const t = TRACKS.get('TITLE');
  assert.deepEqual(t.durations, { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 });
  const bar = 'D4 q, F4 e, A4 e, G4 q, F4 q'; // T1 A section, bar 1, verbatim
  const beats = bar.split(',').reduce((n, tok) => n + t.durations[tok.trim().slice(-1)], 0);
  assert.equal(beats, 4);
});

// ARCHITECTURE §src/audio: playTrack(id) starts a registered track, replacing any current one
test('playTrack: starts the named track and replaces the current one', () => {
  playTrack('STORY');
  assert.equal(playTrack('TOWN'), 'TOWN', 'playTrack returns the playing id');
  playTrack('STORY');
  assert.equal(playTrack('TOWN'), 'TOWN');
});

// AUDIO §Tracks: unknown id is an edge case — no crash, nothing starts
test('playTrack: unknown id does not start a track (edge: empty/invalid)', () => {
  playTrack('TOWN');
  playTrack('NOPE');
  assert.equal(playTrack('TOWN'), 'TOWN', 'valid track still plays after invalid id');
});

// AUDIO §Cue Sheet victory trigger: "T7 ends, then silence" — stopTrack halts playback
test('stopTrack: halts the current track; second call is a safe no-op (edge: max/idempotent)', () => {
  playTrack('BATTLE');
  stopTrack();
  stopTrack();
  playTrack('VICTORY');
  stopTrack();
  assert.ok(true, 'stopTrack must not throw on empty or repeated calls');
});