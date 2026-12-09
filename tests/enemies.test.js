// t-enemies-test: tests are the SPEC for src/data/enemies.js (GDD §8).
// This file runs BEFORE the code exists; tests fail until it is written.
//
// Spec: ENEMIES is the enemy table; wave(battleId) -> EnemyDef[].
// Fields mirror GDD §8 table columns, with short names:
//   id (slug), name, type, lv: [min,max], hp, mp, pa, ma, pad, mad, spd,
//   move, jump, rng: {min,max}, el, ai (behaviour string), abilities (list).
// wave(battleId) returns the exact roster from GDD §12 (B1–B5).
// B5 boss (Hollow Warden) carries 3 phases (GDD §8).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { ENEMIES, wave } = await import('../src/data/enemies.js');

const byName = name => ENEMIES.find(e => e.name === name);

// --- table shape ---------------------------------------------------------

test('GDD §8 table: every enemy carries all spec fields, valid lv/rng', () => {
  assert.ok(Array.isArray(ENEMIES) && ENEMIES.length > 0);
  const seen = new Set();
  for (const e of ENEMIES) {
    for (const k of ['id', 'name', 'type', 'lv', 'hp', 'mp', 'pa', 'ma', 'pad', 'mad', 'spd', 'move', 'jump', 'rng', 'el', 'ai']) {
      assert.ok(k in e, `${e.name} missing field ${k}`);
    }
    assert.ok(Array.isArray(e.lv) && e.lv.length === 2, `${e.name} lv`);
    assert.ok(e.lv[0] <= e.lv[1], `${e.name} lv ${e.lv}`);
    assert.ok(Number.isInteger(e.hp) && e.hp > 0, `${e.name} hp ${e.hp}`);
    assert.ok(Number.isInteger(e.mp) && e.mp >= 0, `${e.name} mp ${e.mp}`);
    assert.ok(Number.isInteger(e.spd) && e.spd > 0, `${e.name} spd ${e.spd}`);
    assert.ok(Number.isInteger(e.move) && e.move >= 0, `${e.name} move ${e.move}`);
    assert.ok(Number.isInteger(e.jump) && e.jump >= 0, `${e.name} jump ${e.jump}`);
    assert.ok(Number.isInteger(e.rng.min) && Number.isInteger(e.rng.max), `${e.name} rng`);
    assert.ok(e.rng.min >= 0 && e.rng.max >= e.rng.min, `${e.name} rng ${e.rng.min}-${e.rng.max}`);
    assert.ok(typeof e.ai === 'string' && e.ai.length > 0, `${e.name} ai`);
    assert.ok(!seen.has(e.id), `duplicate id ${e.id}`);
    seen.add(e.id);
  }
});

// --- roster completeness (all 9 regular enemies from GDD §8) --------------

test('GDD §8 roster: all 9 regular enemies present with correct types', () => {
  const expected = [
    ['Compact Soldier', 'Human'],
    ['Compact Crossbow', 'Human'],
    ['Emberwolf', 'Creature'],
    ['Moss Toad', 'Creature'],
    ['Compact War-priest', 'Human'],
    ['Cinder Knight', 'Human'],
    ['Ash Wraith', 'Creature'],
    ['Bridge Troll', 'Creature'],
    ['Ember Sentinel', 'Creature'],
  ];
  for (const [name, type] of expected) {
    const e = byName(name);
    assert.ok(e, `missing ${name}`);
    assert.equal(e.type, type);
  }
});

// --- Compact Soldier exact stats (edge: lowest HP in roster, resist fire) --

test('GDD §8 Compact Soldier: Lv1–4 HP140 MP0 PA46 MA0 PAD55 MAD24 Spd13 Move5 Jump3 Rng1 Resist Fire', () => {
  const e = byName('Compact Soldier');
  assert.deepEqual(e.lv, [1, 4]);
  assert.equal(e.hp, 140);
  assert.equal(e.mp, 0);
  assert.equal(e.pa, 46);
  assert.equal(e.ma, 0);
  assert.equal(e.pad, 55);
  assert.equal(e.mad, 24);
  assert.equal(e.spd, 13);
  assert.equal(e.move, 5);
  assert.equal(e.jump, 3);
  assert.deepEqual(e.rng, { min: 1, max: 1 });
  assert.equal(e.el, 'Resist Fire');
});

// --- Moss Toad: edge case (lowest HP 44, has MP 12, weak fire) ------------

test('GDD §8 Moss Toad: Lv2–4 HP44 MP12 PA34 MA40 PAD22 MAD30 Spd10 Move3 Jump2 Rng1–3 Weak Fire', () => {
  const e = byName('Moss Toad');
  assert.deepEqual(e.lv, [2, 4]);
  assert.equal(e.hp, 44);
  assert.equal(e.mp, 12);
  assert.equal(e.pa, 34);
  assert.equal(e.ma, 40);
  assert.equal(e.pad, 22);
  assert.equal(e.mad, 30);
  assert.equal(e.spd, 10);
  assert.equal(e.move, 3);
  assert.equal(e.jump, 2);
  assert.deepEqual(e.rng, { min: 1, max: 3 });
  assert.equal(e.el, 'Weak Fire');
});

// --- Ember Sentinel: max level range (8–10), high stats -------------------

test('GDD §8 Ember Sentinel: Lv8–10 HP120 MP40 PA70 MA66 PAD60 MAD56 Spd11 Move4 Jump2 Rng1–4 Resist Fire', () => {
  const e = byName('Ember Sentinel');
  assert.deepEqual(e.lv, [8, 10]);
  assert.equal(e.hp, 120);
  assert.equal(e.mp, 40);
  assert.equal(e.pa, 70);
  assert.equal(e.ma, 66);
  assert.equal(e.pad, 60);
  assert.equal(e.mad, 56);
  assert.equal(e.spd, 11);
  assert.equal(e.move, 4);
  assert.equal(e.jump, 2);
  assert.deepEqual(e.rng, { min: 1, max: 4 });
  assert.equal(e.el, 'Resist Fire');
});

// --- B1 wave: exact roster (3× Compact Soldier Lv1) -----------------------

test('GDD §12 B1: wave("B1") returns 3× Compact Soldier Lv1', () => {
  const w = wave('B1');
  assert.ok(Array.isArray(w));
  assert.equal(w.length, 3);
  for (const e of w) {
    assert.equal(e.name, 'Compact Soldier');
    assert.equal(e.lv[0], 1);
    assert.equal(e.lv[1], 4);
  }
});

// --- B2 wave: 6 enemies (2 Soldier, 2 Crossbow, 1 Wolf, 1 Toad) -----------

test('GDD §12 B2: wave("B2") returns 2× Soldier Lv2, 2× Crossbow Lv2, 1× Wolf Lv3, 1× Toad Lv2', () => {
  const w = wave('B2');
  assert.equal(w.length, 6);
  const soldiers = w.filter(e => e.name === 'Compact Soldier');
  assert.equal(soldiers.length, 2);
  assert.equal(soldiers[0].lv[0], 2);
  const crossbows = w.filter(e => e.name === 'Compact Crossbow');
  assert.equal(crossbows.length, 2);
  assert.equal(crossbows[0].lv[0], 2);
  const wolves = w.filter(e => e.name === 'Emberwolf');
  assert.equal(wolves.length, 1);
  assert.equal(wolves[0].lv[0], 3);
  const toads = w.filter(e => e.name === 'Moss Toad');
  assert.equal(toads.length, 1);
  assert.equal(toads[0].lv[0], 2);
});

// --- B5 wave: includes boss (Hollow Warden) + 8 escorts -------------------

test('GDD §12 B5: wave("B5") returns 9 enemies including the Hollow Warden boss', () => {
  const w = wave('B5');
  assert.equal(w.length, 9);
  const boss = w.find(e => e.name === 'the Hollow Warden');
  assert.ok(boss, 'missing boss');
  assert.ok(Array.isArray(boss.phases) && boss.phases.length === 3, 'boss must have 3 phases');
  const trolls = w.filter(e => e.name === 'Bridge Troll');
  assert.equal(trolls.length, 0, 'B5 has no Bridge Troll');
});

// --- Hollow Warden phases: edge case (all 3 phases with triggers) ---------

test('GDD §8 Hollow Warden: 3 phases with triggers HP≤100% (start), HP≤60%, HP≤25%', () => {
  const boss = byName('the Hollow Warden');
  assert.ok(boss);
  assert.ok(Array.isArray(boss.phases) && boss.phases.length === 3);
  const [p1, p2, p3] = boss.phases;
  assert.equal(p1.trigger, 'Start');
  assert.equal(p2.trigger, 'HP ≤ 60%');
  assert.equal(p3.trigger, 'HP ≤ 25%');
  assert.ok(p2.speedBonus > 0, 'phase 2 speed bonus');
  assert.ok(p3.speedBonus > 0, 'phase 3 speed bonus');
});

// --- B5 wave: unknown battle id returns empty array -----------------------

test('wave(): unknown battle id returns empty array', () => {
  const w = wave('B99');
  assert.ok(Array.isArray(w));
  assert.equal(w.length, 0);
});

// --- B3 wave: 9 enemies (3 Soldier, 2 Crossbow, 1 Knight, 1 Priest) -------

test('GDD §12 B3: wave("B3") returns 3× Soldier Lv4, 2× Crossbow Lv4, 1× Knight Lv5, 1× War-priest Lv4', () => {
  const w = wave('B3');
  assert.equal(w.length, 7);
  const soldiers = w.filter(e => e.name === 'Compact Soldier');
  assert.equal(soldiers.length, 3);
  assert.equal(soldiers[0].lv[0], 4);
  const crossbows = w.filter(e => e.name === 'Compact Crossbow');
  assert.equal(crossbows.length, 2);
  assert.equal(crossbows[0].lv[0], 4);
  const knights = w.filter(e => e.name === 'Cinder Knight');
  assert.equal(knights.length, 1);
  assert.equal(knights[0].lv[0], 5);
  const priests = w.filter(e => e.name === 'Compact War-priest');
  assert.equal(priests.length, 1);
  assert.equal(priests[0].lv[0], 4);
});

// --- B4 wave: 7 escorts + leader Sister Ilyra -----------------------------

test('GDD §12 B4: wave("B4") returns 7 escorts + leader Sister Ilyra (War-priest Lv6)', () => {
  const w = wave('B4');
  assert.equal(w.length, 8);
  const leader = w.find(e => e.name === 'Sister Ilyra');
  assert.ok(leader, 'missing leader Sister Ilyra');
  assert.equal(leader.type, 'Human');
  assert.equal(leader.lv[0], 6);
  const knights = w.filter(e => e.name === 'Cinder Knight');
  assert.equal(knights.length, 2);
  assert.equal(knights[0].lv[0], 5);
  const crossbows = w.filter(e => e.name === 'Compact Crossbow');
  assert.equal(crossbows.length, 2);
  assert.equal(crossbows[0].lv[0], 4);
  const toads = w.filter(e => e.name === 'Moss Toad');
  assert.equal(toads.length, 2);
  assert.equal(toads[0].lv[0], 4);
  const wraiths = w.filter(e => e.name === 'Ash Wraith');
  assert.equal(wraiths.length, 1);
  assert.equal(wraiths[0].lv[0], 5);
  const wolves = w.filter(e => e.name === 'Emberwolf');
  assert.equal(wolves.length, 0, 'B4 has no Emberwolf');
});