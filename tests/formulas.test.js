// t-formulas-test — tests are the spec for src/battle/formulas.js (GDD §3).
// The module does not exist yet; these tests MUST fail until it does.
// Numbers verbatim from docs/GDD.md §3 (damage, hit chance, crit, heal, elements).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  physicalDamage, magicalDamage, hitChance, critChance, healAmount, applyDamage,
} from '../src/battle/formulas.js';

// shortcut: att/def are plain stat objects (no DOM). Field names match GDD §3:
// att: PA, MA, speed, weaponPower/power, accuracy, facing, h, element.
// def: pdef, mdef, speed, accuracy, facing, h, resists/weak (element lists).
const att = (o = {}) => ({
  PA: 66, MA: 62, speed: 13, weaponPower: 100, accuracy: 90,
  facing: 'side', h: 0, element: 'Fire', ...o,
});
const def = (o = {}) => ({
  pdef: 55, mdef: 24, speed: 13, accuracy: 90, facing: 'side', h: 0,
  resists: ['Fire'], weak: [], ...o,
});
// Compact Soldier (GDD §8): PA Def 55, MA Def 24, Speed 13, Resist Fire.

test('GDD §3 worked example 1: physicalDamage(Seryn vs Compact Soldier, side) = 43', () => {
  // dmg = round(PA * weaponPower / 100 * 100 / (pdef + 100))
  // = round(66 * 100/100 * 100/155) = round(42.58) = 43
  assert.equal(physicalDamage(att(), def()), 43);
});

test('GDD §3 worked example 3: magicalDamage Fire 120 into Resist-Fire target = 30, not 60', () => {
  // base = round(MA * power/100 * 100/(mdef+100)) = round(62*1.2*100/124) = 60
  // Fire resisted x0.5 -> 60 * 0.5 = 30 (worked example 3, final value)
  assert.equal(magicalDamage(att({ power: 120 }), def()), 30);
});

test('GDD §3 elemental chart: weak takes x1.5 (Bolt into Emberwolf Weak Ice)', () => {
  // Emberwolf (GDD §8): MA Def 20, Speed 18. Attacker MA 62, power 100, element Bolt.
  // base = round(62 * 100/100 * 100/(20+100)) = round(51.67) = 52 -> wait: 62*1*100/120 = 51.67 -> 52
  // Bolt vs target element Ice: chart Bolt row vs Ice column = 0.5? No — "Weak Ice" means the
  // TARGET is weak to Ice; attacker element Bolt does not exploit it. Use Ice attacker instead.
  const a = att({ MA: 62, power: 100, element: 'Ice' });
  const d = def({ pdef: 55, mdef: 20, speed: 18, resists: [], weak: ['Ice'] });
  // base = round(62 * 100/100 * 100/(20+100)) = round(51.67) = 52; weak x1.5 -> 78
  assert.equal(magicalDamage(a, d), 78);
});

test('GDD §3 elemental chart: neutral x1.0 (Dark vs Compact Soldier)', () => {
  // Silkcut Assassin's Hour: MA 62, power 160, Dark. Soldier takes Dark x1.0 (Balance check).
  // base = round(62 * 160/100 * 100/(24+100)) = round(80.0) = 80 (no multiplier change)
  const a = att({ MA: 62, power: 160, element: 'Dark' });
  const d = def({ resists: ['Fire'], weak: [] });
  assert.equal(magicalDamage(a, d), 80);
});

test('GDD §3 hit worked example 1: hitChance side attack = 90 - 6 + 0 + 0 = 84', () => {
  // evasion = floor(Speed / 2) = floor(13/2) = 6; same facing (side) = 0; same H = 0
  assert.equal(hitChance(att(), def()), 84);
});

test('GDD §3 evasion: floor(Speed / 2) with odd Speed 15 -> 7', () => {
  // Compact Crossbow Speed 15 -> floor(15/2) = 7. 90 - 7 = 83 (side, same H, accuracy 90)
  const d = def({ speed: 15 });
  assert.equal(hitChance(att(), d), 83);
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

test('GDD §3 crit: critChance = 5 + (attSpeed - defSpeed)/2, clamped 5-40', () => {
  // Seryn speed 12 (Ashblade Lv1) vs Soldier 13: 5 + (12-13)/2 = 4.5 -> clamps to 5
  assert.equal(critChance(att({ speed: 12 }), def()), 5);
  // Equal speed -> 5
  assert.equal(critChance(att({ speed: 13 }), def()), 5);
  // +20 speed diff -> 5 + 10 = 15
  assert.equal(critChance(att({ speed: 33 }), def({ speed: 13 })), 15);
  // +100 diff -> 5 + 50 = 55 -> clamps to 40
  assert.equal(critChance(att({ speed: 113 }), def({ speed: 13 })), 40);
});

test('GDD §3 crit multiplies final damage by 1.5, rounded', () => {
  // 43 base damage crits -> round(43 * 1.5) = round(64.5) = 65
  const u = { hp: 200, maxHp: 200 };
  assert.equal(applyDamage(u, 43, { crit: true }), 65);
  assert.equal(u.hp, 135);
  // no crit -> unchanged
  const v = { hp: 200, maxHp: 200 };
  assert.equal(applyDamage(v, 43, { crit: false }), 43);
  assert.equal(v.hp, 157);
});

test('GDD §3 heal: healAmount(power, ma, maxHp) capped at 60% of max HP', () => {
  // heal = round(magicPower * (MA + 40) / 100), capped at 60% of max HP
  // Hearthkeeper Mend power 110, MA 58: round(110 * 98/100) = round(107.8) = 108
  // maxHp 100 -> cap 60 -> 60 (capped)
  assert.equal(healAmount(110, 58, 100), 60);
  // maxHp 200 -> cap 120; 108 < 120 so 108 stands
  assert.equal(healAmount(110, 58, 200), 108);
  // MA 0 edge: round(100 * 40/100) = 40, cap at 60% of 200 = 120 -> 40
  assert.equal(healAmount(100, 0, 200), 40);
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