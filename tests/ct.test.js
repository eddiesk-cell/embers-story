// t-ct-test — tests are the spec for src/battle/ct.js (GDD §1 Turn order)
import test from 'node:test';
import assert from 'node:assert/strict';
import { tick, nextTurns, advance, endTurn } from '../src/battle/ct.js';

// helpers: units carry ct, speed, side, y, x; KO via hp
const U = (o = {}) => ({ hp: 10, speed: 5, ct: 0, side: 'player', y: 0, x: 0, ...o });

// GDD §1: tick = exactly one tick — every living unit gains Speed once, ready units keep their CT
test('GDD §1: tick grows Speed once and does not consume ready CT', () => {
  const u = U({ speed: 20 });
  const turns = tick([u]);
  assert.equal(turns.length, 0); // 20 < 100
  assert.equal(u.ct, 20); // gained Speed once; tick must NOT change CT of ready units
});

// GDD §1: units act when CT >= 100 after growth
test('GDD §1: unit acts at CT >= 100, tick does not change its CT', () => {
  const u = U({ speed: 20, ct: 80 });
  const turns = tick([u]);
  assert.equal(turns.length, 1);
  assert.equal(turns[0].unit, u);
  assert.equal(u.ct, 100); // one tick adds Speed once: 80 + 20 = 100; CT stays 100
});

// GDD §1: endTurn(unit, {moved, acted}) — CT = CT - 100 + (moved?0:20) + (acted?0:20)
test('GDD §1: endTurn — plain Wait keeps 40', () => {
  const u = U({ speed: 100, ct: 100 });
  endTurn(u, { moved: false, acted: false });
  assert.equal(u.ct, 40); // 100 - 100 + 20 (no move) + 20 (no act)
});

test('GDD §1: endTurn — moved-and-acted 0, moved-only 20, acted-only 20', () => {
  const movedActed = U({ speed: 100, ct: 100 });
  endTurn(movedActed, { moved: true, acted: true }); // no bonuses
  assert.equal(movedActed.ct, 0);

  const movedOnly = U({ speed: 100, ct: 100 });
  endTurn(movedOnly, { moved: true, acted: false }); // did not act: +20
  assert.equal(movedOnly.ct, 20);

  const actedOnly = U({ speed: 100, ct: 100 });
  endTurn(actedOnly, { moved: false, acted: true }); // did not move: +20
  assert.equal(actedOnly.ct, 20);
});

// GDD §1: KO'd units gain no CT and never act
test('GDD §1: dead units gain no CT per tick', () => {
  const u = U({ speed: 10, ct: 50, hp: 0 });
  tick([u]);
  assert.equal(u.ct, 50);
  assert.equal(tick([u]).length, 0);
});

// GDD §1: ties break by higher Speed, then lower y, then lower x, then player before enemy
test('GDD §1: tie at equal CT breaks by Speed, then position, then side', () => {
  const slow = U({ speed: 5, ct: 100 });
  const fast = U({ speed: 9, ct: 100 });
  assert.equal(tick([slow, fast])[0].unit, fast); // higher speed first

  const sameSpeedHiY = U({ speed: 5, ct: 100, y: 2 });
  const sameSpeedLoY = U({ speed: 5, ct: 100, y: 1 });
  assert.equal(tick([sameSpeedHiY, sameSpeedLoY])[0].unit, sameSpeedLoY); // lower y first

  const sameHiX = U({ speed: 5, ct: 100, y: 1, x: 3 });
  const sameLoX = U({ speed: 5, ct: 100, y: 1, x: 1 });
  assert.equal(tick([sameHiX, sameLoX])[0].unit, sameLoX); // lower x first

  const enemy = U({ speed: 5, ct: 100, y: 1, x: 1, side: 'enemy' });
  const player = U({ speed: 5, ct: 100, y: 1, x: 1, side: 'player' });
  assert.equal(tick([enemy, player])[0].unit, player); // player before enemy
});

// GDD §1: empty list
test('GDD §1 edge: empty units list yields no turns', () => {
  assert.deepEqual(tick([]), []);
  assert.deepEqual(nextTurns([], 12), []);
});

// GDD §1: 0 ticks — no growth, nothing acts
test('GDD §1 edge: zero speed and zero ticks', () => {
  const u = U({ speed: 0 });
  tick([u]);
  assert.equal(u.ct, 0);
  advance(u, 0);
  assert.equal(u.ct, 0);
});

// GDD §1: a Speed-14 unit acts about every 7 ticks (100/14 = 7.14); endTurn cost 0 loop
test('GDD §1: Speed-14 acts about every 7 ticks (cost 0 after turn)', () => {
  const u = U({ speed: 14 });
  let ready = 0;
  let ticks = 0;
  while (ticks < 20) {
    const turns = tick([u]);
    ticks++;
    if (turns.length) { ready++; endTurn(u, { moved: true, acted: true }); }
  }
  assert.ok(ready >= 2); // 100/14 = 7.14 ticks to first act, then ~every 8
  assert.equal(ticks, 20);
});

// GDD §1: nextTurns assumes every unit moves and acts — cost 0 after each turn (no bonuses)
test('GDD §1: nextTurns order matches CT maths with cost 0 after each turn', () => {
  const slow = U({ speed: 10 });
  const fast = U({ speed: 20 });
  const turns = nextTurns([slow, fast], 4);
  // both start at 0; fast (speed 20) acts at tick 5, slow (speed 10) at tick 10,
  // then fast again at 10 (ct 0 + 2*20 = 40? no: fast acts at 5 -> ct 0, +50 at t10;
  // slow acts at 10 -> ct 0. At t10 fast has 100 (5*20=100), slow has 100 (10*10).
  // tie at t10: fast has higher speed -> fast first, then slow.
  const order = turns.map(t => t.unit);
  assert.equal(order[0], fast); // fast acts first (5 ticks vs 10)
  assert.equal(order[1], slow);
  assert.equal(order[2], fast); // t10 tie -> higher speed first
  assert.equal(order[3], slow);
  // original CT values unchanged by the simulation
  assert.equal(slow.ct, 0);
  assert.equal(fast.ct, 0);
});

// GDD §1: nextTurns returns n turns
test('GDD §1: nextTurns(units, n) returns n turns', () => {
  const units = [U({ speed: 30 }), U({ speed: 25 }), U({ speed: 20, side: 'enemy' })];
  const turns = nextTurns(units, 12);
  assert.equal(turns.length, 12);
  assert.equal(units[0].ct, 0);
  assert.equal(units[1].ct, 0);
});

// GDD §1: advance(unit, ticks) applies tick growth to a single unit
test('GDD §1: advance grows CT by speed per tick', () => {
  const u = U({ speed: 10 });
  advance(u, 5);
  assert.equal(u.ct, 50);
  advance(u, 5);
  assert.equal(u.ct, 100);
});

// GDD §1: delayed spells — a Cast gains 10 CT per tick, resolves when CT reaches Charge
test('GDD §1: delayed spell — Cast gains 10 CT/tick, resolves at Charge; Charge 0 instant', () => {
  const caster = U({ speed: 14 });
  const cast = { ct: 0, charge: 30, caster, resolved: false };
  tick([caster, cast]); // cast ct 10; caster ct 14
  assert.equal(cast.ct, 10);
  assert.equal(cast.resolved, false); // 10 < 30
  tick([caster, cast]); // ct 20
  assert.equal(caster.ct, 28); // caster had 2 growth steps
  tick([caster, cast]); // ct 30 -> resolves on the 3rd tick
  assert.equal(cast.ct, 30);
  assert.equal(cast.resolved, true);
  assert.equal(caster.ct, 42); // 3 growth steps at Speed 14

  // Charge 80 -> 8 ticks
  const caster2 = U({ speed: 14 });
  const cast80 = { ct: 0, charge: 80, caster: caster2, resolved: false };
  for (let i = 0; i < 8; i++) tick([caster2, cast80]);
  assert.equal(cast80.resolved, true);
  assert.equal(cast80.ct, 80);

  // Charge 0 -> instant
  const instant = { ct: 0, charge: 0, caster: caster2, resolved: false };
  tick([caster2, instant]);
  assert.equal(instant.resolved, true);
  assert.equal(instant.ct, 0);
});

// GDD §1: delayed spell cancelled if caster KO'd before resolution; MP not refunded
test('GDD §1: delayed spell cancelled when caster KO\'d; MP not refunded', () => {
  const caster = U({ speed: 14, mp: 5 });
  const cast = { ct: 0, charge: 30, caster, resolved: false };
  tick([caster, cast]); // ct 10
  caster.hp = 0; // KO'd before resolution
  tick([caster, cast]);
  assert.equal(cast.resolved, false);
  assert.equal(caster.mp, 5); // not refunded
});

// GDD §1: Sleep freezes CT growth
test('GDD §1: Sleep freezes CT growth', () => {
  const u = U({ speed: 10, status: 'sleep' });
  tick([u]);
  assert.equal(u.ct, 0);
});

// GDD §1: Regress rewinds CT by 50% (floor)
test('GDD §1: Regress rewinds CT by 50% floored', () => {
  const u = U({ speed: 10, ct: 75, status: 'regress' });
  tick([u]); // regress applies then no growth
  assert.equal(u.ct, 37); // floor(75 * 0.5) = 37, no speed gain while regressing
});

// GDD §1: Stop sets CT to 0 instantly and ends the turn
test('GDD §1: Stop sets CT to 0 instantly', () => {
  const u = U({ speed: 10, ct: 60, status: 'stop' });
  tick([u]);
  assert.equal(u.ct, 0);
});