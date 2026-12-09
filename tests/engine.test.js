// t-engine-test — tests are the spec for src/battle/engine.js
// GDD §12 Battles, §11 Tutorial, §3 Damage, §6 Status, §9 Progression, §10 Economy
import test from 'node:test';
import assert from 'node:assert/strict';
import { startBattle, battleUpdate, serialize } from '../src/battle/engine.js';

// B1 party (GDD §12): Seryn 1,6; Tomas 1,7; Mother Heslop 0,6
const party = [
  { id: 'seryn', x: 1, y: 6, side: 'player', story: true, hp: 100, maxHp: 100, speed: 14 },
  { id: 'tomas', x: 1, y: 7, side: 'player', story: true, hp: 80, maxHp: 80, speed: 10 },
  { id: 'heslop', x: 0, y: 6, side: 'player', story: true, hp: 70, maxHp: 70, speed: 8 },
];
// B1 enemies (GDD §12): 3× Compact Soldier at 8,4 / 9,6 / 7,9
const enemies = [
  { id: 'e1', x: 8, y: 4, side: 'enemy', story: false, hp: 140, maxHp: 140, speed: 13 },
  { id: 'e2', x: 9, y: 6, side: 'enemy', story: false, hp: 140, maxHp: 140, speed: 13 },
  { id: 'e3', x: 7, y: 9, side: 'enemy', story: false, hp: 140, maxHp: 140, speed: 13 },
];

// GDD §12 B1: startBattle sets up 12×12 map, 3 party + 3 enemies, tutorial active
test('GDD §12 B1: startBattle creates battle with correct map size, units, and tutorial', () => {
  const b = startBattle('B1', party, enemies);
  assert.equal(b.mapSize, 12);
  assert.equal(b.phase, 'setup');
  assert.equal(b.units.length, 6);
  assert.equal(b.tutorial.active, true);
  assert.equal(b.tutorial.step, 1);
});

// GDD §12 B1: startBattle places units at scripted positions
test('GDD §12 B1: units placed at their scripted start positions', () => {
  const b = startBattle('B1', party, enemies);
  const seryn = b.units.find(u => u.id === 'seryn');
  assert.equal(seryn.x, 1);
  assert.equal(seryn.y, 6);
  const e1 = b.units.find(u => u.id === 'e1');
  assert.equal(e1.x, 8);
  assert.equal(e1.y, 4);
});

// GDD §12 B4: leader-KO ends battle regardless of escorts
test('GDD §12 B4: defeating the leader ends the battle immediately', () => {
  const b = startBattle('B4', party, enemies);
  b.phase = 'playing';
  // KO the leader (Sister Ilyra = e1 at 7,3 in B4, but we reuse e1 here)
  b.units.find(u => u.id === 'e1').hp = 0;
  battleUpdate(b, 100); // one tick
  assert.equal(b.phase, 'victory');
});

// GDD §6: KO countdown — Seryn countdown ending loses the battle (post-tutorial)
test('GDD §6: Seryn KO countdown reaching 0 loses the battle', () => {
  const b = startBattle('B1', party, enemies);
  b.phase = 'playing';
  b.tutorial.active = false; // post-tutorial: player can lose (GDD §11 line 581)
  const seryn = b.units.find(u => u.id === 'seryn');
  seryn.hp = 0;
  seryn.koCountdown = 0; // already at zero
  battleUpdate(b, 100);
  assert.equal(b.phase, 'defeat');
});

// GDD §6: KO countdown — non-Seryn story character removed from battle during it
test('GDD §6: non-Seryn story character countdown ends removes them from battle', () => {
  const b = startBattle('B1', party, enemies);
  b.phase = 'playing';
  b.tutorial.active = false; // post-tutorial: player can lose (GDD §11 line 581)
  const tomas = b.units.find(u => u.id === 'tomas');
  tomas.hp = 0;
  tomas.koCountdown = 1;
  b.units.filter(u => u.side === 'player' && u.hp > 0)
    .forEach(u => { if (u.id !== 'tomas') u.koCountdown--; });
  tomas.koCountdown = 0;
  battleUpdate(b, 100);
  // removed from b.units during the battle (GDD §6)
  assert.equal(b.units.find(u => u.id === 'tomas'), undefined);
});

// GDD §12 B3: Guest KO = lose condition
test('GDD §12 B3: Guest KO triggers defeat', () => {
  const guest = { id: 'wren', x: 2, y: 7, side: 'guest', story: false, hp: 60, maxHp: 60, speed: 0 };
  const b = startBattle('B3', party, enemies, { guest });
  b.phase = 'playing';
  b.units.find(u => u.id === 'wren').hp = 0;
  battleUpdate(b, 100);
  assert.equal(b.phase, 'defeat');
});

// GDD §10: battle rewards paid on victory
test('GDD §10: victory awards correct marks/EXP/JP for B1', () => {
  const b = startBattle('B1', party, enemies);
  b.phase = 'victory';
  assert.equal(b.reward.marks, 300);
  assert.equal(b.reward.exp, 120);
  assert.equal(b.reward.jp, 60);
});

// GDD §11: tutorial cannot be skipped — steps run in order
test('GDD §11: tutorial steps advance in order, cannot skip', () => {
  const b = startBattle('B1', party, enemies);
  assert.equal(b.tutorial.step, 1);
  b.tutorial.completeStep();
  assert.equal(b.tutorial.step, 2);
  assert.equal(b.tutorial.completed.length, 1);
});

// GDD §11: player cannot lose B1 during T1–T8; auto-revive at 30% HP
test('GDD §11: tutorial auto-revive KO unit at 30% HP once', () => {
  const b = startBattle('B1', party, enemies);
  b.phase = 'playing';
  b.tutorial.step = 5; // within T1-T8
  const tomas = b.units.find(u => u.id === 'tomas');
  tomas.hp = 0;
  battleUpdate(b, 100);
  assert.equal(tomas.hp, Math.floor(tomas.maxHp * 0.3)); // 30% of 80 = 24
  assert.equal(b.tutorial.reviveUsed, true);
});

// GDD §12: serialize returns a plain object (no class instance)
test('GDD §12: serialize returns a plain serializable object', () => {
  const b = startBattle('B1', party, enemies);
  const s = serialize(b);
  assert.equal(typeof s, 'object');
  assert.ok(s.mapSize === 12);
  assert.ok(Array.isArray(s.units));
  assert.equal(s.phase, 'setup');
});

// Edge: empty party
test('Edge: empty party produces battle with zero player units', () => {
  const b = startBattle('B1', [], enemies);
  assert.equal(b.units.filter(u => u.side === 'player').length, 0);
});

// Edge: battleUpdate with dt=0 does nothing
test('Edge: battleUpdate with dt=0 is a no-op', () => {
  const b = startBattle('B1', party, enemies);
  b.phase = 'playing';
  const before = serialize(b);
  battleUpdate(b, 0);
  const after = serialize(b);
  assert.deepEqual(before, after);
});