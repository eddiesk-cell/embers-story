import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// ARCHITECTURE.md §Save: key "ember-story-ch1-save", wrapper { v: 1, state },
// load() -> null on version mismatch, never partially merges.
// We stub the browser localStorage (no DOM allowed).
let store;
beforeEach(() => {
  store = {};
  globalThis.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
});

const { save, load, hasSave } = await import('../src/core/save.js');

const STATE = {
  v: 1, chapter: 1, flags: {},
  party: [{ id: 'seryn', name: 'Seryn', job: 'ashblade', level: 1, exp: 0 }],
  marks: 500, inventory: { items: {} }, shopStock: {},
  tavern: { battle: 0, offers: [] }, progress: { battle: 0, stage: 0 },
  settings: { volume: 0.8, sfxVolume: 0.8, speed: 1 },
};

test('ARCHITECTURE §Save: save() -> true and hasSave() -> bool', () => {
  assert.equal(save(STATE), true);
  assert.equal(hasSave(), true);
});

test('ARCHITECTURE §Save: no save yet -> load() null, hasSave() false', () => {
  assert.equal(load(), null);
  assert.equal(hasSave(), false);
});

test('ARCHITECTURE §Save: stored under key "ember-story-ch1-save"', () => {
  save(STATE);
  assert.ok(store['ember-story-ch1-save'], 'expected key ember-story-ch1-save');
});

test('ARCHITECTURE §Save: stored as JSON { v: 1, state }', () => {
  save(STATE);
  const raw = JSON.parse(store['ember-story-ch1-save']);
  assert.equal(raw.v, 1);
  assert.deepEqual(raw.state, STATE);
});

test('ARCHITECTURE §Save: round-trip save/load returns GameState', () => {
  save(STATE);
  const got = load();
  assert.deepEqual(got, STATE);
});

test('ARCHITECTURE §Save: version mismatch -> load() null, save still exists', () => {
  store['ember-story-ch1-save'] = JSON.stringify({ v: 99, state: { chapter: 3 } });
  assert.equal(load(), null);
  assert.equal(hasSave(), true);
});

test('ARCHITECTURE §Save: corrupt JSON -> load() null, hasSave() false', () => {
  store['ember-story-ch1-save'] = '{not json';
  assert.equal(load(), null);
  assert.equal(hasSave(), false);
});

test('ARCHITECTURE §Save: empty state (0 marks, empty party) round-trips', () => {
  const empty = { ...STATE, marks: 0, party: [], flags: {} };
  save(empty);
  assert.deepEqual(load(), empty);
});