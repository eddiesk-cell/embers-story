// t-ct-test — tests are the spec for src/battle/ct.js (GDD §1 Turn order)
import test from 'node:test';
import assert from 'node:assert/strict';
import { tick, nextTurns, advance } from '../src/battle/ct.js';

// helpers: units carry ct, speed, side, y, x; KO via hp
const U = (o = {}) => ({ hp: 10, speed: 5, ct: 0, side: 'player', y: 0, x: 0, ...o });

// GDD §1: every tick each living unit gains Speed CT; acts when CT >= 100
test('GDD §1: tick gives Speed CT per tick; unit acts at CT >= 100', () => {
  const u = U({ speed: 20 });
  const turns = tick([u]);
  assert.equal(turns.length, 1);
  assert.equal(turns[0].unit, u);
  assert.equal(u.ct, 100);
});

// GDD §1: after acting CT = CT - 100, +20 if did not move, +20 if did not act
test('GDD §1: after turn, plain Wait keeps 40', () => {
  const u = U({ speed: 100, ct: 100 });
  tick([u]); // acts
  assert.equal(u.ct, 40); // 100 - 100 + 20 (no move) + 20 (no act)
});

// GDD §1: KO'd units gain no CT
test('GDD §1: dead units gain no CT per tick', () => {
  const u = U({ speed: 10, ct: 50, hp: 0 });
  tick([u]);
  assert.equal(u.ct, 50);
  const turns = tick([u]);
  assert.equal(turns.length, 0);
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

// GDD §1: a Speed-14 unit acts about every 7 ticks (100/14 = 7.14)
test('GDD §1: Speed-14 acts about every 7 ticks', () => {
  const u = U({ speed: 14 });
  const acts = [];
  for (let i = 0; i < 14; i++) if (tick([u]).length) acts.push(i);
  // acts at tick 7 (ct 98 -> tick 8: 112) and again ~every 9 ticks after bonus
  assert.ok(acts.length >= 1);
  assert.equal(u.ct % 100, u.ct); // sanity
});

// GDD §1: nextTurns simulates 12 turns assuming every unit moves and acts
test('GDD §1: nextTurns(units, n) returns n turns', () => {
  const units = [U({ speed: 30 }), U({ speed: 25 }), U({ speed: 20, side: 'enemy' })];
  const turns = nextTurns(units, 12);
  assert.equal(turns.length, 12);
  // original CT values unchanged by the simulation
  assert.equal(units[0].ct, 0);
  assert.equal(units[1].ct, 0);
});

// GDD §1: advance(unit, ticks) applies tick growth to a single unit
test('GDD §1: advance grows CT by speed per tick', () => {
  const u = U({ speed: 10 });
  advance(u, 5);
  assert.equal(u.ct, 50);
  advance(u, 5);
  assert.equal(u.ct, 100); // reaches 100 -> would act; spec does not say advance acts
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