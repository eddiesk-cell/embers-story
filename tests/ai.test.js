// t-ai-test — tests are the spec for src/battle/ai.js (GDD §8 Enemies + §2 Movement + §12 Battles)
import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseAction } from '../src/battle/ai.js';

// Action shape the tests assert on: { kind: 'move'|'attack'|'ability'|'wait', ... }
// shortcut: minimal state object; engine will supply the real one later.

const U = (o = {}) => ({
  side: 'player', hp: 10, maxHp: 10, mp: 0, maxMp: 0,
  x: 0, y: 0, move: 5, jump: 3, rng: 1, ...o,
});

// B1 scripted board: 12x12, flat H 0 (GDD §12 B1). Enemy Compact Soldier Lv1 (HP 140, Spd 13, Move 5).
const soldier = (x, y, o = {}) => ({
  id: 'soldier', kind: 'Compact Soldier', side: 'enemy',
  hp: 140, maxHp: 140, mp: 0, maxMp: 0,
  x, y, move: 5, jump: 3, rng: 1, ai: 'Aggressive', ...o,
});

const S = (units, o = {}) => ({ units, map: { w: 12, h: 12, height: () => 0 }, ...o });

// GDD §8 Compact Soldier — Aggressive: closes to the nearest unit and attacks
test('GDD §8 Compact Soldier Aggressive: out of range it moves toward the nearest unit', () => {
  const e = soldier(8, 4);
  const p = U({ x: 1, y: 6, side: 'player' });
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'move');
  assert.ok(Math.abs(a.to.x - e.x) + Math.abs(a.to.y - e.y) > 0, 'must move');
  assert.ok(Math.abs(a.to.x - p.x) + Math.abs(a.to.y - p.y) < Math.abs(e.x - p.x) + Math.abs(e.y - p.y),
    'move must reduce distance to nearest unit');
});

// GDD §8 Compact Soldier — attacks when its Rng 1 is satisfied; never retreats
test('GDD §8 Compact Soldier Aggressive: adjacent target means attack, not retreat', () => {
  const e = soldier(8, 4);
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p);
});

// GDD §8 target scoring: nearest unit wins. Aggressive never retreats even when hurt.
test('GDD §8 Aggressive: targets the nearest unit regardless of HP', () => {
  const e = soldier(5, 5);
  const near = U({ x: 6, y: 5, hp: 10, side: 'player' });
  const far = U({ x: 2, y: 5, hp: 2, side: 'player' });
  const a = chooseAction(S([e, near, far]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, near);
});

// GDD §8 Compact Crossbow — Ranged kiter: stays 3+ tiles from the nearest unit; steps back if adjacent.
test('GDD §8 Compact Crossbow Kiter: adjacent target makes it step back (move away)', () => {
  const e = { id: 'cb', kind: 'Compact Crossbow', side: 'enemy', hp: 110, maxHp: 110, mp: 0, maxMp: 0,
    x: 8, y: 4, move: 5, jump: 3, rngMin: 2, rngMax: 5, ai: 'Ranged kiter' };
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'move');
  assert.ok(Math.abs(a.to.x - p.x) + Math.abs(a.to.y - p.y) >= 3, 'must end 3+ tiles from the unit');
});

// GDD §8 Compact Crossbow — attacks a unit inside its 2-5 range band without moving.
test('GDD §8 Compact Crossbow Kiter: attacks from range 2-5, no move', () => {
  const e = { id: 'cb', kind: 'Compact Crossbow', side: 'enemy', hp: 110, maxHp: 110, mp: 0, maxMp: 0,
    x: 8, y: 4, move: 5, jump: 3, rngMin: 2, rngMax: 5, ai: 'Ranged kiter' };
  const p = U({ x: 5, y: 4, side: 'player' }); // distance 3, in band
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p);
});

// GDD §8 Moss Toad — Tongue Lash (knock 1) when it can: adjacent target available.
test('GDD §8 Moss Toad: uses Tongue Lash when adjacent', () => {
  const e = { id: 'toad', kind: 'Moss Toad', side: 'enemy', hp: 44, maxHp: 44, mp: 12, maxMp: 12,
    x: 8, y: 4, move: 3, jump: 2, rngMin: 1, rngMax: 3, ai: 'Aggressive',
    abilities: [{ name: 'Tongue Lash', mp: 0, power: 90, rngMin: 1, rngMax: 2 }] };
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Tongue Lash');
  assert.equal(a.target, p);
});

// GDD §8 Compact War-priest — Cautious healer: heals the lowest-HP ally within 5 with Mend before attacking.
test('GDD §8 War-priest: heals lowest-HP ally within 5 before attacking', () => {
  const e = { id: 'priest', kind: 'Compact War-priest', side: 'enemy', hp: 46, maxHp: 46, mp: 34, maxMp: 34,
    x: 8, y: 4, move: 4, jump: 2, rngMin: 1, rngMax: 5, ai: 'Cautious healer',
    abilities: [{ name: 'Mend', mp: 6, power: 100, rngMin: 1, rngMax: 5, target: 'ally' }] };
  const ally1 = soldier(8, 3, { hp: 20 }); // hurt ally within 5
  const ally2 = soldier(8, 2, { hp: 100 }); // hurt less
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, ally1, ally2, p]), e);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Mend');
  assert.equal(a.target, ally1); // lowest HP ally wins
});

// GDD §8 War-priest — Mend only when an ally is below 70% HP within 5; otherwise Ember Bolt.
test('GDD §8 War-priest: no hurt ally within 5 means Ember Bolt attack', () => {
  const e = { id: 'priest', kind: 'Compact War-priest', side: 'enemy', hp: 46, maxHp: 46, mp: 34, maxMp: 34,
    x: 8, y: 4, move: 4, jump: 2, rngMin: 1, rngMax: 5, ai: 'Cautious healer',
    abilities: [{ name: 'Mend', mp: 6, power: 100, rngMin: 1, rngMax: 5, target: 'ally' },
      { name: 'Ember Bolt', mp: 5, power: 90, rngMin: 1, rngMax: 5, target: 'enemy' }] };
  const ally = soldier(8, 3, { hp: 40 }); // 40/46 = 87% >= 70% -> no heal
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, ally, p]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p);
});

// GDD §8 Cinder Knight — Guards the leader: never leaves its boss within 3 tiles.
test('GDD §8 Cinder Knight: stays within 3 tiles of its boss (move never exceeds leash)', () => {
  const boss = { id: 'boss', kind: 'Hollow Warden', side: 'enemy', hp: 260, maxHp: 260, mp: 120, maxMp: 120,
    x: 7, y: 2, move: 5, jump: 3, rngMin: 1, rngMax: 6, ai: 'Boss script' };
  const knight = { id: 'ck', kind: 'Cinder Knight', side: 'enemy', hp: 160, maxHp: 160, mp: 0, maxMp: 0,
    x: 6, y: 4, move: 5, jump: 3, rng: 1, ai: 'Guards the leader', boss };
  const p = U({ x: 1, y: 8, side: 'player' }); // far away; knight must not run toward it
  const a = chooseAction(S([boss, knight, p]), knight);
  if (a.kind === 'move') {
    const dist = Math.abs(a.to.x - boss.x) + Math.abs(a.to.y - boss.y);
    assert.ok(dist <= 3, `move must stay within 3 tiles of boss, got ${dist}`);
  }
});

// GDD §2 Movement: no corner cutting through two blocked orthogonal neighbours.
test('GDD §2 no corner cutting: blocked diagonally, AI does not squeeze through', () => {
  const e = soldier(5, 5);
  const p = U({ x: 3, y: 3, side: 'player' });
  const map = { w: 12, h: 12, height: () => 0,
    blocked: [[4, 5], [5, 4]] }; // the two orthogonal neighbours on the diagonal are blocked
  const a = chooseAction(S([e, p], { map }), e);
  if (a.kind === 'move') {
    assert.ok(!(a.to.x === 4 && a.to.y === 4), 'cannot enter 4,4 diagonally past two blocked neighbours');
  }
});

// GDD §8 Boss — phase 2 at HP <= 60% (156/260): speed +6, summons; AI still acts.
test('GDD §8 Hollow Warden phase 2 trigger HP<=60%: returns an action, does not crash', () => {
  const boss = { id: 'boss', kind: 'Hollow Warden', side: 'enemy', hp: 150, maxHp: 260, mp: 120, maxMp: 120,
    x: 7, y: 2, move: 5, jump: 3, rngMin: 1, rngMax: 6, ai: 'Boss script', phase: 2 };
  const p = U({ x: 7, y: 8, side: 'player' });
  const a = chooseAction(S([boss, p]), boss);
  assert.ok(['move', 'attack', 'ability', 'wait'].includes(a.kind));
});

// Edge: no living enemies other than this one and no players -> must not crash, returns wait.
test('Edge: no players on board -> wait, no crash', () => {
  const e = soldier(8, 4);
  const a = chooseAction(S([e]), e);
  assert.equal(a.kind, 'wait');
});

// Edge: tie between two equidistant targets -> deterministic pick (same input, same output).
test('Edge: equidistant targets tie breaks deterministically', () => {
  const e = soldier(5, 5);
  const p1 = U({ x: 5, y: 3, side: 'player' }); // distance 2
  const p2 = U({ x: 7, y: 5, side: 'player' }); // distance 2
  const s1 = chooseAction(S([e, p1, p2]), e);
  const s2 = chooseAction(S([e, p2, p1]), e); // same units, different order
  assert.deepEqual(s1, s2);
});

// Edge: enemy already adjacent to target with mp 0 -> attack (physical), never ability.
test('Edge: 0 MP means no ability choice; physical attack instead', () => {
  const e = { id: 'sent', kind: 'Ember Sentinel', side: 'enemy', hp: 120, maxHp: 120, mp: 0, maxMp: 40,
    x: 8, y: 4, move: 4, jump: 2, rngMin: 1, rngMax: 4, ai: 'Aggressive',
    abilities: [{ name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 }] };
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p);
});

// Edge: dead enemy units are ignored for target scoring.
test('Edge: KO units are ignored as targets', () => {
  const e = soldier(5, 5);
  const dead = U({ x: 6, y: 5, hp: 0, side: 'player' });
  const alive = U({ x: 3, y: 5, hp: 5, side: 'player' });
  const a = chooseAction(S([e, dead, alive]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, alive);
});