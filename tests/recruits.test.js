// t-recruits-test: tests are the SPEC for src/data/recruits.js (GDD §10, STORY §Name pools).
// Must fail while the code does not exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { POOLS, recruit } = await import('../src/data/recruits.js');

// STORY.md "Name pools" section, verbatim: 24 given names, mixed genders.
const GIVEN = ['Aldric', 'Bran', 'Corwin', 'Doria', 'Edda', 'Fjorn', 'Greta', 'Halvar',
  'Ingrid', 'Jory', 'Kira', 'Leofric', 'Maren', 'Niall', 'Orla', 'Petyr', 'Quill',
  'Rowan', 'Sigrid', 'Torval', 'Una', 'Varik', 'Wenda', 'Yorn'];

test('STORY §Name pools: POOLS exposes the 24 given names, exact and unique', () => {
  const given = POOLS.given;
  assert.deepEqual([...given].sort(), [...GIVEN].sort());
  assert.equal(given.length, 24);
  assert.equal(new Set(given).size, 24);
});

test('STORY §Name pools: surnames are town/region names, non-empty strings', () => {
  const surnames = POOLS.surnames;
  assert.ok(Array.isArray(surnames) && surnames.length > 0);
  for (const s of surnames) assert.ok(typeof s === 'string' && s.length > 0);
});

test('GDD §10 price formula: 120 + level*60 for the tavern level table', () => {
  const levels = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 }; // B1..B5
  for (const [battle, level] of Object.entries(levels)) {
    const { cost } = recruit({ battleNumber: Number(battle), name: 'Kira', job: 'Silkcut' });
    assert.equal(cost, 120 + level * 60, `B${battle} level ${level}`);
  }
});

test('GDD §10 price table numbers: B1=240, B3=360, B5=480 marks', () => {
  assert.equal(recruit({ battleNumber: 1, name: 'Una', job: 'Ashblade' }).cost, 240);
  assert.equal(recruit({ battleNumber: 3, name: 'Orla', job: 'Emberwright' }).cost, 360);
  assert.equal(recruit({ battleNumber: 5, name: 'Bran', job: 'Longshot' }).cost, 480);
});

test('GDD §10: story recruits join by script and cost no marks', () => {
  for (const name of ['Kestrel', 'Marrow', 'Ash', 'Vess']) {
    const { cost } = recruit({ battleNumber: 2, name, job: 'Silkcut' });
    assert.equal(cost, 0, `${name} is a story recruit`);
  }
});

test('GDD §10: job is carried through unchanged from the input', () => {
  const { job } = recruit({ battleNumber: 1, name: 'Edda', job: 'Hearthkeeper' });
  assert.equal(job, 'Hearthkeeper');
});

test('GDD §10: returned shape is exactly {cost, job}, both present', () => {
  const result = recruit({ battleNumber: 4, name: 'Torval', job: 'Silkcut' });
  assert.deepEqual(Object.keys(result).sort(), ['cost', 'job']);
  assert.equal(typeof result.cost, 'number');
  assert.equal(typeof result.job, 'string');
});

test('edge: empty name string does not throw and still returns {cost, job}', () => {
  const { cost, job } = recruit({ battleNumber: 1, name: '', job: 'Ashblade' });
  assert.equal(typeof cost, 'number');
  assert.equal(job, 'Ashblade');
});

test('edge: battle 0 (pre-first-battle) is priced from the formula without throwing', () => {
  const { cost, job } = recruit({ battleNumber: 0, name: 'Greta', job: 'Silkcut' });
  assert.ok(Number.isFinite(cost) && cost >= 0);
  assert.equal(job, 'Silkcut');
});

test('edge: ties — same input twice returns identical result', () => {
  const a = recruit({ battleNumber: 3, name: 'Maren', job: 'Hearthkeeper' });
  const b = recruit({ battleNumber: 3, name: 'Maren', job: 'Hearthkeeper' });
  assert.deepEqual(a, b);
});