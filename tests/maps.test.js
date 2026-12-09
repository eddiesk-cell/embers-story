// t-maps-test: tests are the SPEC for src/data/maps/index.js (GDD §12).
// This file runs BEFORE the code exists; tests fail until it is written.
//
// Spec (from the brief): MAPS -> {b1..b5}, get(id) -> MapDef
// MapDef contains: size (square map dimensions), heights (terrain heights),
// partyStart, enemies, objective, reward (marks, exp, jp), after (narrative consequence).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { MAPS, get } = await import('../src/data/maps/index.js');

// GDD §12: all maps are square, x,y from 0. Heights in half-block units.
// Map sizes per battle: B1=12×12, B2=13×13, B3=14×14, B4=15×15, B5=16×16

// --- registry shape ------------------------------------------------------

test('GDD §12: MAPS exports exactly b1,b2,b3,b4,b5', () => {
  assert.ok(MAPS && typeof MAPS === 'object');
  const keys = Object.keys(MAPS).sort();
  assert.deepEqual(keys, ['b1', 'b2', 'b3', 'b4', 'b5']);
});

test('GDD §12: get(id) returns MapDef for each battle', () => {
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5']) {
    const map = get(id);
    assert.ok(map, `get(${id}) returned nothing`);
    assert.ok(typeof map === 'object');
  }
});

test('GDD §12: map sizes are square and match battle numbers (12,13,14,15,16)', () => {
  const sizes = { b1: 12, b2: 13, b3: 14, b4: 15, b5: 16 };
  for (const [id, expected] of Object.entries(sizes)) {
    const map = get(id);
    assert.ok(map.size, `${id} missing size`);
    assert.ok(Array.isArray(map.size) && map.size.length === 2, `${id} size must be [w,h]`);
    assert.equal(map.size[0], expected, `${id} width`);
    assert.equal(map.size[1], expected, `${id} height`);
    assert.equal(map.size[0], map.size[1], `${id} not square`);
  }
});

// --- B1 specific (tutorial skirmish) --------------------------------------

test('GDD §12 B1: map size 12×12, party starts at specified tiles', () => {
  const b1 = get('b1');
  assert.deepEqual(b1.size, [12, 12]);
  assert.ok(b1.partyStart, 'B1 missing partyStart');
  // Seryn 1,6; Tomas 1,7; Mother Heslop 0,6
  const seryn = b1.partyStart.find(u => u.id === 'seryn');
  const tomas = b1.partyStart.find(u => u.id === 'tomas');
  const heslop = b1.partyStart.find(u => u.id === 'heslop');
  assert.ok(seryn && tomas && heslop, 'B1 party incomplete');
  assert.deepEqual(seryn.start, { x: 1, y: 6 });
  assert.deepEqual(tomas.start, { x: 1, y: 7 });
  assert.deepEqual(heslop.start, { x: 0, y: 6 });
});

test('GDD §12 B1: 3 enemies, reward 300 marks / 120 EXP / 60 JP', () => {
  const b1 = get('b1');
  assert.ok(Array.isArray(b1.enemies) && b1.enemies.length === 3, 'B1 enemy count');
  assert.ok(b1.reward, 'B1 missing reward');
  assert.equal(b1.reward.marks, 300);
  assert.equal(b1.reward.exp, 120);
  assert.equal(b1.reward.jp, 60);
});

// --- B2 specific (forest ravine) ------------------------------------------

test('GDD §12 B2: map size 13×13, 6 enemies (4 types), reward 700/300/150', () => {
  const b2 = get('b2');
  assert.deepEqual(b2.size, [13, 13]);
  assert.ok(Array.isArray(b2.enemies) && b2.enemies.length === 6, 'B2 enemy count');
  assert.ok(b2.reward);
  assert.equal(b2.reward.marks, 700);
  assert.equal(b2.reward.exp, 300);
  assert.equal(b2.reward.jp, 150);
});

// --- B3 specific (river crossing, guest protection) -----------------------

test('GDD §12 B3: map size 14×14, guest Wren present, objective is protect', () => {
  const b3 = get('b3');
  assert.deepEqual(b3.size, [14, 14]);
  assert.ok(b3.partyStart, 'B3 missing partyStart');
  // Guest: Wren at 2,7
  const wren = b3.partyStart.find(u => u.id === 'wren');
  assert.ok(wren, 'B3 missing guest Wren');
  assert.deepEqual(wren.start, { x: 2, y: 7 });
  assert.ok(b3.objective, 'B3 missing objective');
  assert.ok(b3.objective.includes('protect') || b3.objective.includes('guest') || b3.objective.includes('Wren'), 'B3 objective should mention protection');
});

test('GDD §12 B3: 7 enemies, reward 1100 marks / 900 EXP / 260 JP', () => {
  const b3 = get('b3');
  assert.ok(Array.isArray(b3.enemies) && b3.enemies.length === 7, 'B3 enemy count');
  assert.ok(b3.reward);
  assert.equal(b3.reward.marks, 1100);
  assert.equal(b3.reward.exp, 900);
  assert.equal(b3.reward.jp, 260);
});

// --- B4 specific (ruined chapel, leader battle) ---------------------------

test('GDD §12 B4: map size 15×15, leader Sister Ilyra, objective is defeat-leader', () => {
  const b4 = get('b4');
  assert.deepEqual(b4.size, [15, 15]);
  assert.ok(Array.isArray(b4.enemies) && b4.enemies.length === 8, 'B4 enemy count');
  assert.ok(b4.objective, 'B4 missing objective');
  assert.ok(b4.objective.includes('leader') || b4.objective.includes('Ilyra') || b4.objective.includes('Defeat'), 'B4 objective mentions leader defeat');
  assert.ok(b4.reward);
  assert.equal(b4.reward.marks, 1800);
  assert.equal(b4.reward.exp, 2300);
  assert.equal(b4.reward.jp, 450);
});

// --- B5 specific (Ember gate, boss battle) ---------------------------------

test('GDD §12 B5: map size 16×16, boss Hollow Warden, objective is defeat-boss', () => {
  const b5 = get('b5');
  assert.deepEqual(b5.size, [16, 16]);
  assert.ok(Array.isArray(b5.enemies) && b5.enemies.length === 9, 'B5 enemy count');
  const hasBoss = b5.enemies.some(e => e.name.includes('Hollow Warden') || e.boss);
  assert.ok(hasBoss, 'B5 should include Hollow Warden boss');
  assert.ok(b5.objective, 'B5 missing objective');
  assert.ok(b5.objective.includes('boss') || b5.objective.includes('Hollow Warden') || b5.objective.includes('Defeat'), 'B5 objective mentions boss defeat');
  assert.ok(b5.reward);
  assert.equal(b5.reward.marks, 3000);
  assert.equal(b5.reward.exp, 1600);
  assert.equal(b5.reward.jp, 800);
});

// --- after-effects (narrative consequences) --------------------------------

test('GDD §12: each battle specifies "after" consequences (joins, shop stages, hub)', () => {
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5']) {
    const map = get(id);
    assert.ok(map.after, `${id} missing after`);
    assert.ok(typeof map.after === 'string' || Array.isArray(map.after), `${id} after shape`);
  }
});

// --- edge cases: unknown id, case sensitivity ------------------------------

test('Edge cases: get(unknown) returns undefined or null, not crash', () => {
  const result = get('b999');
  assert.ok(result === undefined || result === null, 'get(unknown) should return undefined/null');
});

test('Edge cases: MAPS has exactly 5 keys, get rejects empty string', () => {
  const keys = Object.keys(MAPS);
  assert.equal(keys.length, 5);
  const empty = get('');
  assert.ok(empty === undefined || empty === null, 'get("") should return undefined/null');
});

