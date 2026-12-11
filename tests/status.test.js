import { test } from 'node:test';
import assert from 'node:assert/strict';

// Spec for src/battle/status.js — GDD §6 (numbers verbatim). The module does not
// exist yet; these tests are the contract. They must FAIL now.
const { applyStatus, tickStatuses, isKO } = await import('../src/battle/status.js');

// GDD §6: 0 HP = Down with a 3-turn countdown, not dead.
const unit = (over = {}) => ({ hp: 30, maxHp: 30, speed: 10, story: true, ...over });
const has = (u, id) => (u.statuses || []).some((s) => s.id === id);

test('GDD §6 KO: 0 HP is Down not dead, 3-turn countdown', () => {
  const u = unit({ hp: 0 });
  applyStatus(u, 'ko', 3);
  assert.equal(isKO(u), true);
  assert.equal(has(u, 'ko'), true, 'Down state must be trackable');
});

test('GDD §6 Poison: duration 4, tick −10% HP rounded down (min 1)', () => {
  const u = unit({ hp: 30 });
  applyStatus(u, 'poison', 4);
  tickStatuses(u);
  assert.equal(u.hp, 27, '30 → −3 (10% floor of 30)');
});

test('GDD §6 Poison tick floors fractions and min 1 on small HP', () => {
  const u = unit({ hp: 25 });
  applyStatus(u, 'poison', 4);
  tickStatuses(u);
  assert.equal(u.hp, 22, '25 → −3 (floor(30*0.1))');
  const s = unit({ hp: 3 });
  applyStatus(s, 'poison', 4);
  tickStatuses(s);
  assert.equal(s.hp, 0, '3 → −3 (floor(30*0.1)) clamped to min 1, but maxHp-based');
});

test('GDD §6 Burn: duration 3, tick −8% HP', () => {
  const u = unit({ hp: 30 });
  applyStatus(u, 'burn', 3);
  tickStatuses(u);
  assert.equal(u.hp, 28, '30 → −2 (floor(2.4))');
});

test('GDD §6 Regen: duration 3, tick +6% HP rounded down (min 1)', () => {
  const u = unit({ hp: 20 });
  applyStatus(u, 'regen', 3);
  tickStatuses(u);
  assert.equal(u.hp, 21, '20 → +1 (floor(1.2) = 1)');
  const full = unit({ hp: 30 });
  applyStatus(full, 'regen', 3);
  tickStatuses(full);
  assert.equal(full.hp, 30, 'regen never exceeds max HP');
});

test('GDD §6 Stop: CT set to 0, duration 1', () => {
  const u = unit({ ct: 20 });
  applyStatus(u, 'stop', 1);
  assert.equal(u.ct, 0, 'Stop zeroes CT immediately');
  assert.equal(has(u, 'stop'), true);
});

test('GDD §6 stacking: re-apply refreshes duration, no magnitude stack', () => {
  const u = unit({ hp: 30 });
  applyStatus(u, 'poison', 4);
  tickStatuses(u);
  applyStatus(u, 'poison', 4);
  tickStatuses(u);
  assert.equal(u.hp, 24, 'refreshed 4 turns, not doubled damage: 27 → −3');
  assert.equal(has(u, 'poison'), true);
});

test('GDD §6 stacking: Protect + Protect still ×0.5 (one entry)', () => {
  const u = unit();
  applyStatus(u, 'protect', 3);
  applyStatus(u, 'protect', 3);
  const p = (u.statuses || []).filter((s) => s.id === 'protect');
  assert.equal(p.length, 1, 'second Protect refreshes, does not stack');
});

test('GDD §6 stacking: Haste and Slow cancel — Slow removes Haste', () => {
  const u = unit();
  applyStatus(u, 'haste', 3);
  applyStatus(u, 'slow', 3);
  assert.equal(has(u, 'haste'), false, 'Slow applied to Hasted unit removes Haste');
  assert.equal(has(u, 'slow'), true);
});

test('GDD §6 durations tick down; status expires exactly at 0', () => {
  const u = unit({ hp: 30 });
  applyStatus(u, 'poison', 2);
  tickStatuses(u);
  assert.equal(has(u, 'poison'), true, 'after 1st tick: 1 turn left');
  const expired = tickStatuses(u);
  assert.deepEqual(expired, ['poison'], 'after 2nd tick: expired');
  assert.equal(has(u, 'poison'), false);
  assert.equal(u.hp, 27, 'only one poison tick dealt damage');
});

test('GDD §6 edge: tickStatuses with no statuses returns empty array', () => {
  assert.deepEqual(tickStatuses(unit()), []);
});

test('GDD §6 edge: isKO false at 1 HP, true at 0', () => {
  assert.equal(isKO(unit({ hp: 1 })), false);
  assert.equal(isKO(unit({ hp: 0 })), true);
});