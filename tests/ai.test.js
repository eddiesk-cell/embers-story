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

// GDD §8 War-priest — Mend only when an ally is below 70% HP within 5; otherwise Ember Bolt (ability).
test('GDD §8 War-priest: no hurt ally within 5 means Ember Bolt ability', () => {
  const e = { id: 'priest', kind: 'Compact War-priest', side: 'enemy', hp: 46, maxHp: 46, mp: 34, maxMp: 34,
    x: 8, y: 4, move: 4, jump: 2, rngMin: 1, rngMax: 5, ai: 'Cautious healer',
    abilities: [{ name: 'Mend', mp: 6, power: 100, rngMin: 1, rngMax: 5, target: 'ally' },
      { name: 'Ember Bolt', mp: 5, power: 90, rngMin: 1, rngMax: 5, target: 'enemy' }] };
  const ally = soldier(8, 3, { hp: 130 }); // 130/140 = 93% >= 70% -> no heal
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, ally, p]), e);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Ember Bolt');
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

// GDD §8 Emberwolf — Flanker: pathfinds to the tile behind its target and attacks the back.
test('GDD §8 Emberwolf Flanker: moves to the tile behind the target, not adjacent-front', () => {
  const e = { id: 'wolf', kind: 'Emberwolf', side: 'enemy', hp: 62, maxHp: 62, mp: 0, maxMp: 0,
    x: 8, y: 4, move: 6, jump: 4, rng: 1, ai: 'Flanker' };
  // player at 5,5 facing north; the back tile is 5,6 (opposite facing)
  const p = U({ x: 5, y: 5, side: 'player', facing: 'N' });
  const map = { w: 12, h: 12, height: () => 0 };
  const a = chooseAction(S([e, p], { map }), e);
  assert.equal(a.kind, 'move');
  const dist = Math.abs(a.to.x - p.x) + Math.abs(a.to.y - p.y);
  assert.ok(dist <= 1, 'ends adjacent to target');
  // must land on the back tile (5,6), not the front (5,4)
  assert.deepEqual({ x: a.to.x, y: a.to.y }, { x: 5, y: 6 }, 'lands on the tile behind the target');
});

// GDD §8 Ash Wraith — Aggressive: Chill Touch (Ice) first action of battle, then melee if adjacent.
test('GDD §8 Ash Wraith: first action of battle is Chill Touch, not melee', () => {
  const e = { id: 'wraith', kind: 'Ash Wraith', side: 'enemy', hp: 58, maxHp: 58, mp: 26, maxMp: 26,
    x: 8, y: 4, move: 5, jump: 4, rngMin: 1, rngMax: 4, ai: 'Aggressive',
    abilities: [{ name: 'Chill Touch', mp: 0, power: 100, rngMin: 1, rngMax: 1, target: 'enemy', status: 'Slow 2' }] };
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p], { firstTurn: true }), e);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Chill Touch');
});

// GDD §8 Ash Wraith — after its first action, melee if adjacent (no Chill Touch spam).
test('GDD §8 Ash Wraith: after first action and adjacent, melee attack', () => {
  const e = { id: 'wraith', kind: 'Ash Wraith', side: 'enemy', hp: 58, maxHp: 58, mp: 26, maxMp: 26,
    x: 8, y: 4, move: 5, jump: 4, rngMin: 1, rngMax: 4, ai: 'Aggressive',
    abilities: [{ name: 'Chill Touch', mp: 0, power: 100, rngMin: 1, rngMax: 1, target: 'enemy', status: 'Slow 2' }] };
  const p = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p], { firstTurn: false }), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p);
});

// GDD §8 Bridge Troll — Area blocker: holds a chokepoint; Ground Slam (radius 1) when 2+ units in radius.
test('GDD §8 Bridge Troll: holds chokepoint tile when no unit is in radius 1', () => {
  const e = { id: 'troll', kind: 'Bridge Troll', side: 'enemy', hp: 140, maxHp: 140, mp: 0, maxMp: 0,
    x: 6, y: 4, move: 4, jump: 2, rng: 1, ai: 'Area blocker', holdTile: { x: 6, y: 4 },
    abilities: [{ name: 'Ground Slam', mp: 0, power: 120, rngMin: 1, rngMax: 1, rad: 1 }] };
  const p = U({ x: 10, y: 4, side: 'player' }); // far away
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'wait');
});

// GDD §8 Bridge Troll (ability table, GDD line 383) — Ground Slam when 2+ player units are within radius 1.
test('GDD §8 Bridge Troll: uses Ground Slam when 2+ player units are within radius 1', () => {
  const e = { id: 'troll', kind: 'Bridge Troll', side: 'enemy', hp: 140, maxHp: 140, mp: 0, maxMp: 0,
    x: 6, y: 4, move: 4, jump: 2, rng: 1, ai: 'Area blocker', holdTile: { x: 6, y: 4 },
    abilities: [{ name: 'Ground Slam', mp: 0, power: 120, rngMin: 1, rngMax: 1, rad: 1 }] };
  // two players both adjacent (dist 1) to the troll at 6,4
  const p1 = U({ x: 6, y: 3, side: 'player' });
  const p2 = U({ x: 7, y: 4, side: 'player' });
  const a = chooseAction(S([e, p1, p2]), e);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Ground Slam');
});

// GDD §8 Bridge Troll — only one player adjacent means plain melee attack, not Ground Slam.
test('GDD §8 Bridge Troll: melee attack when only one player is adjacent', () => {
  const e = { id: 'troll', kind: 'Bridge Troll', side: 'enemy', hp: 140, maxHp: 140, mp: 0, maxMp: 0,
    x: 6, y: 4, move: 4, jump: 2, rng: 1, ai: 'Area blocker', holdTile: { x: 6, y: 4 },
    abilities: [{ name: 'Ground Slam', mp: 0, power: 120, rngMin: 1, rngMax: 1, rad: 1 }] };
  const p = U({ x: 6, y: 3, side: 'player' }); // single adjacent player
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p);
});

// GDD §8 Ember Sentinel — Aggressive: Emberflare on clusters (2+ party units clustered in radius 1), melee otherwise.
test('GDD §8 Ember Sentinel: Emberflare when 2+ party units stand in its radius', () => {
  const e = { id: 'sent', kind: 'Ember Sentinel', side: 'enemy', hp: 120, maxHp: 120, mp: 40, maxMp: 40,
    x: 8, y: 4, move: 4, jump: 2, rngMin: 1, rngMax: 4, ai: 'Aggressive',
    abilities: [{ name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 }] };
  // two party units both within radius 1 of the sentinel at 8,4
  const p1 = U({ x: 7, y: 4, side: 'player' });
  const p2 = U({ x: 8, y: 3, side: 'player' });
  const a = chooseAction(S([e, p1, p2]), e);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Emberflare');
  // a.at is a tile 1..5 from the sentinel whose radius-1 blast covers both p1 and p2
  const d = Math.abs(a.at.x - e.x) + Math.abs(a.at.y - e.y);
  assert.ok(d >= 1 && d <= 5, `at must be 1..5 from sentinel, got ${d} -> (${a.at.x},${a.at.y})`);
  for (const p of [p1, p2]) {
    const pd = Math.abs(a.at.x - p.x) + Math.abs(a.at.y - p.y);
    assert.ok(pd <= 1, `blast radius 1 from (${a.at.x},${a.at.y}) must cover (${p.x},${p.y})`);
  }
  assert.ok(a.target === p1 || a.target === p2, 'target must be one of the clustered units');
});

// GDD §8 Ember Sentinel — melee otherwise (only one unit in radius, rest out of Emberflare range).
test('GDD §8 Ember Sentinel: melee when only one unit is in range', () => {
  const e = { id: 'sent', kind: 'Ember Sentinel', side: 'enemy', hp: 120, maxHp: 120, mp: 40, maxMp: 40,
    x: 8, y: 4, move: 4, jump: 2, rngMin: 1, rngMax: 4, ai: 'Aggressive',
    abilities: [{ name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 }] };
  const p1 = U({ x: 7, y: 4, side: 'player' }); // adjacent, in radius
  const p2 = U({ x: 2, y: 4, side: 'player' }); // distance 6, beyond rngMax 5
  const a = chooseAction(S([e, p1, p2]), e);
  assert.equal(a.kind, 'attack');
  assert.equal(a.target, p1);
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

// GDD §8 B5 boss — Phase 1 (full HP): first action is Emberflare, aimed at the visible Hearthkeeper.
test('GDD §8 Hollow Warden phase 1: first action is Emberflare targeting the visible healer', () => {
  const boss = { id: 'boss', kind: 'Hollow Warden', side: 'enemy', hp: 260, maxHp: 260, mp: 120, maxMp: 120,
    x: 7, y: 2, move: 5, jump: 3, rngMin: 1, rngMax: 6, ai: 'Boss script', phase: 1, gate: { x: 7, y: 2 },
    abilities: [{ name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 },
      { name: 'Ember Bolt', mp: 5, power: 90, rngMin: 1, rngMax: 5 }] };
  const healer = U({ x: 7, y: 7, side: 'player', job: 'Hearthkeeper', hp: 10 }); // visible, in range
  const other = U({ x: 2, y: 14, side: 'player', job: 'Ashblade', hp: 10 });
  const a = chooseAction(S([boss, healer, other], { map: { w: 16, h: 16, height: () => 0 } }), boss);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Emberflare');
  assert.equal(a.target, healer); // healer wins over the non-healer in range
});

// GDD §8 B5 boss — Phase 2 (HP ≤ 60%): on its 3rd turn in phase 2 it chooses Cinder Wall.
test('GDD §8 Hollow Warden phase 2: 3rd turn in phase 2 chooses Cinder Wall', () => {
  const boss = { id: 'boss', kind: 'Hollow Warden', side: 'enemy', hp: 150, maxHp: 260, mp: 120, maxMp: 120,
    x: 7, y: 2, move: 5, jump: 3, rngMin: 1, rngMax: 6, ai: 'Boss script', phase: 2, gate: { x: 7, y: 2 },
    turnsInPhase: 3,
    abilities: [{ name: 'Cinder Wall', mp: 0, power: 0, rngMin: 0, rngMax: 6, rad: 0 },
      { name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 }] };
  const p = U({ x: 7, y: 6, side: 'player' });
  const a = chooseAction(S([boss, p]), boss);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Cinder Wall');
});

// GDD §8 B5 boss — Phase 3 (HP ≤ 25%): on its 2nd turn in phase 3 it chooses Emberfall.
test('GDD §8 Hollow Warden phase 3: 2nd turn in phase 3 chooses Emberfall', () => {
  const boss = { id: 'boss', kind: 'Hollow Warden', side: 'enemy', hp: 60, maxHp: 260, mp: 120, maxMp: 120,
    x: 7, y: 2, move: 5, jump: 3, rngMin: 1, rngMax: 6, ai: 'Boss script', phase: 3, gate: { x: 7, y: 2 },
    turnsInPhase: 2,
    abilities: [{ name: 'Emberfall', mp: 26, power: 180, rngMin: 0, rngMax: 7, rad: 3 },
      { name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 }] };
  const p = U({ x: 7, y: 6, side: 'player', hp: 3 }); // player group within 5 and HP < 60%
  const a = chooseAction(S([boss, p]), boss);
  assert.equal(a.kind, 'ability');
  assert.equal(a.ability, 'Emberfall');
});

// GDD §8 B5 boss — leash: never moves more than 2 tiles from its gate.
test('GDD §8 Hollow Warden leash: move stays within 2 tiles of its gate', () => {
  const boss = { id: 'boss', kind: 'Hollow Warden', side: 'enemy', hp: 260, maxHp: 260, mp: 120, maxMp: 120,
    x: 7, y: 2, move: 5, jump: 3, rngMin: 1, rngMax: 6, ai: 'Boss script', phase: 1, gate: { x: 7, y: 2 },
    abilities: [{ name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1 }] };
  // player far beyond reach so the boss must move toward it
  const p = U({ x: 1, y: 14, side: 'player' });
  const a = chooseAction(S([boss, p], { map: { w: 16, h: 16, height: () => 0 } }), boss);
  if (a.kind === 'move') {
    const dist = Math.abs(a.to.x - boss.gate.x) + Math.abs(a.to.y - boss.gate.y);
    assert.ok(dist <= 2, `move must stay within 2 tiles of gate 7,2, got ${dist} -> (${a.to.x},${a.to.y})`);
  }
});

// Edge: dead enemy units are ignored for target scoring. A turn is move AND act (GDD §1): the engine calls
// chooseAction twice — first a move toward the nearest living unit, then the act from the new tile.
test('Edge: KO units are ignored as targets', () => {
  const e = soldier(5, 5);
  const dead = U({ x: 6, y: 5, hp: 0, side: 'player' });
  const alive = U({ x: 3, y: 5, hp: 5, side: 'player' });
  const first = chooseAction(S([e, dead, alive]), e);
  assert.equal(first.kind, 'move');
  assert.deepEqual({ x: first.to.x, y: first.to.y }, { x: 4, y: 5 }, 'moves adjacent to alive, never toward dead');
  e.x = first.to.x; e.y = first.to.y; e.moved = true;
  const second = chooseAction(S([e, dead, alive]), e);
  assert.equal(second.kind, 'attack');
  assert.equal(second.target, alive);
});

// Edge: out of range never attacks — the turn is move toward the target (GDD §1 move AND act).
test('Edge: out of range means move, not attack', () => {
  const e = soldier(5, 5);
  const p = U({ x: 8, y: 5, side: 'player' }); // 3 tiles away, range 1
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'move');
  assert.notEqual(a.kind, 'attack');
});

// Edge: no second move — already moved, still out of range -> wait, facing the player (east).
test('Edge: already moved and out of range means wait facing the target', () => {
  const e = soldier(5, 5);
  e.moved = true;
  const p = U({ x: 8, y: 5, side: 'player' }); // still 3 tiles away
  const a = chooseAction(S([e, p]), e);
  assert.equal(a.kind, 'wait');
  assert.equal(a.facing, 'E');
});