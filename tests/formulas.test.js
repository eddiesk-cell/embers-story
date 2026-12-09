// t-formulas-test — tests are the spec for src/battle/formulas.js (GDD §3).
// The module does not exist yet; these tests MUST fail until it does.
// Numbers verbatim from docs/GDD.md §3 (damage, hit chance, crit, heal).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  physicalDamage, magicalDamage, hitChance, applyDamage,
} from '../src/battle/formulas.js';

// shortcut: att/def are plain stat objects (no DOM). The implementer decides
// exact field names; these match GDD §3 stat names plus the documented extras.
// Fields used: PA, MA, pdef, mdef, speed, weaponPower, accuracy, facing, h.
const att = (o = {}) => ({
  PA: 66, MA: 62, speed: 13, weaponPower: 100, accuracy: 90,
  facing: 'side', h: 0, ...o,
});
const def = (o = {}) => ({
  pdef: 55, mdef: 24, speed: 13, accuracy: 90, facing: 'side', h: 0, ...o,
});
// Compact Soldier (GDD §8): PA Def 55, MA Def 24, Speed 13.

test('GDD §3 worked example 1: physicalDamage(Seryn vs Compact Soldier, side) = 43', () => {
  // dmg = round(PA * weaponPower / 100 * 100 / (pdef + 100))
  // = round(66 * 100/100 * 100/155) = round(42.58) = 43
  assert.equal(physicalDamage(att(), def()), 43);
});

test('GDD §3 worked example 3: magicalDamage(Fire power 120 into MAD 24) = 60', () => {
  // dmg = round(MA * power / 100 * 100 / (mdef + 100))
  // = round(62 * 120/100 * 100/124) = round(60.0) = 60 (before resist)
  assert.equal(magicalDamage(att({ power: 120 }), def()), 60);
});

test('GDD §3 hit worked example 1: hitChance side attack = 90 - 6 + 0 + 0 = 84', () => {
  // evasion = floor(Speed / 2) = floor(13/2) = 6; same facing (side) = 0; same H = 0
  assert.equal(hitChance(att(), def()), 84);
});

test('GDD §3 hit worked example 2: back + 1 half-block higher clamps to 97', () => {
  // 90 - 6 + 20 (back) + 5 (1 half-block higher) = 109 -> clamp(20, 97) = 97
  const a = att({ facing: 'back', h: 1 });
  assert.equal(hitChance(a, def()), 97);
});

test('GDD §3 hit clamp floor: 20 minimum even when heavily penalised', () => {
  // front (-10), attacker 3 half-blocks lower (-15), target speed 40 -> ev 20
  const a = att({ facing: 'front', h: -3, accuracy: 60 });
  const d = def({ speed: 40 });
  assert.equal(hitChance(a, d), 20); // 60 - 20 - 10 - 15 = 15 -> clamps to 20
});

test('GDD §3 height bonus caps: max +/-15 (3 half-blocks)', () => {
  // 5 half-blocks higher would be +25 but caps at +15: 90 - 6 + 0 + 15 = 99 -> 97
  const a = att({ h: 5 });
  assert.equal(hitChance(a, def()), 97);
  // 5 half-blocks lower caps at -15: 90 - 6 - 15 = 69
  const b = att({ h: -5 });
  assert.equal(hitChance(b, def()), 69);
});

test('GDD §3 balance check: staff 80 basic vs Compact Soldier = 18', () => {
  // round(34 * 80/100 * 100/155) = round(17.55) = 18
  assert.equal(physicalDamage(att({ PA: 34, weaponPower: 80 }), def()), 18);
});

test('GDD §3 applyDamage: subtracts HP, returns applied amount, never below 0', () => {
  const u = { hp: 100, maxHp: 100 };
  assert.equal(applyDamage(u, 43), 43);
  assert.equal(u.hp, 57);
  assert.equal(applyDamage(u, 90), 57); // overkill: applied clamped to remaining HP
  assert.equal(u.hp, 0);
  assert.equal(applyDamage(u, 0), 0); // edge: zero damage is legal
  assert.equal(u.hp, 0);
});