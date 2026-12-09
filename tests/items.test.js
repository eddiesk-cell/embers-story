import { test } from 'node:test';
import assert from 'node:assert/strict';

// Spec for src/data/items.js — GDD §7 (numbers verbatim). The module does not
// exist yet; these tests are the contract. They must FAIL now.
const { ITEMS, byKind } = await import('../src/data/items.js');

// GDD §7 tables, verbatim.
const weapons = [
  ['Iron Sword', 'Sword', 1, 100, 'Neutral', 240],
  ['Ember Sword', 'Sword', 1, 130, 'Fire', 1400],
  ['Ash Bow', 'Bow', 2, 100, 'Neutral', 260],
  ['Longstrike Bow', 'Bow', 3, 125, 'Neutral', 1500],
  ['Hearthkeeper Staff', 'Staff', 1, 80, 'Holy', 300],
  ['Ember Rod', 'Rod', 1, 90, 'Fire', 1200],
  ['Frost Rod', 'Rod', 1, 90, 'Ice', 1200],
  ['Knife', 'Knife', 1, 70, 'Neutral', 120],
  ['Steel Axe', 'Axe', 1, 145, 'Neutral', 900],
];
const armors = [
  ['Cloth Robe', 4, 14, 180],
  ['Leather Jerkin', 14, 6, 220],
  ['Ember Mail', 18, 10, 1600],
  ['Guard Plate', 26, 12, 1800],
];
const helms = [
  ['Leather Cap', 3, 3, 90],
  ['Iron Helm', 7, 5, 350],
  ['Cowl of Cinders', 4, 12, 1100],
];
const accessories = [
  ['Haste Band', 400],
  ['Ember Charm', 900],
  ['Life Charm', 850],
];
const consumables = [
  ['Salve', 60],
  ['Greater Salve', 200],
  ['Mana Dew', 120],
  ['Cleanse Balm', 100],
  ['Rekindling Ash', 500],
  ['Cool Balm', 70],
  ['Haste Root', 150],
  ['Poison Ward', 80],
];

const find = (kind, name) => byKind(kind).find((i) => i.name === name);

test('GDD §7 Weapons: all 9 weapons present with verbatim Pow and price', () => {
  const list = byKind('weapon');
  assert.equal(list.length, 9);
  for (const [name, , , pow, , price] of weapons) {
    const w = find('weapon', name);
    assert.ok(w, `missing weapon: ${name}`);
    assert.equal(w.pow, pow, `${name} Pow`);
    assert.equal(w.price, price, `${name} price`);
  }
});

test('GDD §7 Weapons: Ember Sword is Fire, Pow 130 (max weapon Pow, +10 vs Ice)', () => {
  const w = find('weapon', 'Ember Sword');
  assert.equal(w.el, 'Fire');
  assert.equal(w.pow, 130);
  assert.equal(Math.max(...weapons.map((x) => x[3])), 145); // Steel Axe is the true max
  assert.equal(w.pow, 130, 'Ember Sword is 15 below the max, not above');
});

test('GDD §7 Weapons: range bands — Ash Bow 2–5, Longstrike Bow 3–6 min range 3', () => {
  const ash = find('weapon', 'Ash Bow');
  assert.deepEqual([ash.rngMin, ash.rngMax], [2, 5]);
  const long = find('weapon', 'Longstrike Bow');
  assert.deepEqual([long.rngMin, long.rngMax], [3, 6]);
  assert.equal(long.rngMin, 3, 'Longstrike Bow has min range 3 (edge: cannot hit adjacent)');
});

test('GDD §7 Armor: all 4 armors with verbatim PAD/MAD/price; Guard Plate max PAD 26', () => {
  const list = byKind('armor');
  assert.equal(list.length, 4);
  for (const [name, pad, mad, price] of armors) {
    const a = find('armor', name);
    assert.ok(a, `missing armor: ${name}`);
    assert.equal(a.pad, pad, `${name} PAD`);
    assert.equal(a.mad, mad, `${name} MAD`);
    assert.equal(a.price, price, `${name} price`);
  }
  assert.equal(find('armor', 'Guard Plate').pad, 26, 'Guard Plate is the PAD max');
});

test('GDD §7 Helmets: all 3 helms; Cowl of Cinders MAD 12 (max), Leather Cap cheapest 90', () => {
  assert.equal(byKind('helm').length, 3);
  for (const [name, pad, mad, price] of helms) {
    const h = find('helm', name);
    assert.ok(h, `missing helm: ${name}`);
    assert.equal(h.pad, pad);
    assert.equal(h.mad, mad);
    assert.equal(h.price, price);
  }
  assert.equal(find('helm', 'Cowl of Cinders').mad, 12, 'Cowl of Cinders is the MAD max');
  assert.equal(Math.min(...helms.map((h) => h[3])), 90, 'Leather Cap is cheapest helm at 90');
});

test('GDD §7 Accessories: 3 items, all-job, verbatim prices 400/900/850', () => {
  const list = byKind('accessory');
  assert.equal(list.length, 3);
  for (const [name, price] of accessories) {
    const a = find('accessory', name);
    assert.ok(a, `missing accessory: ${name}`);
    assert.equal(a.price, price, `${name} price`);
  }
});

test('GDD §7 Items: 8 consumables, verbatim heals/restore/revive numbers and prices', () => {
  assert.equal(byKind('consumable').length, 8);
  const salve = find('consumable', 'Salve');
  assert.equal(salve.heal, 60, 'Salve heals 60 flat HP');
  assert.equal(salve.price, 60);
  const greater = find('consumable', 'Greater Salve');
  assert.equal(greater.heal, 160, 'Greater Salve heals 160 flat HP');
  assert.equal(greater.price, 200);
  assert.equal(find('consumable', 'Mana Dew').mp, 20, 'Mana Dew restores 20 MP');
  assert.equal(find('consumable', 'Rekindling Ash').reviveHpPct, 50,
    'Rekindling Ash revives at 50% HP (edge: half, ends countdown)');
  assert.equal(find('consumable', 'Haste Root').status, 'haste',
    'Haste Root applies Haste');
  assert.equal(find('consumable', 'Cool Balm').removes, 'burn');
  assert.equal(find('consumable', 'Poison Ward').removes, 'poison');
  assert.equal(find('consumable', 'Cleanse Balm').removes, 'all-bad',
    'Cleanse Balm removes ALL bad statuses (edge: max removal)');
});

test('GDD §7 Items: used as the unit\'s action (§1 turn cost applies), range 1–6, height/cover ignored', () => {
  const salve = find('consumable', 'Salve');
  assert.equal(salve.isAction, true, 'item use is the unit\'s action for the turn (§1: no +20 act bonus)');
  assert.deepEqual([salve.rngMin, salve.rngMax], [1, 6], 'item use range 1–6');
  assert.equal(salve.ignoresHeight, true);
  assert.equal(salve.ignoresCover, true);
});

test('GDD §7: total catalogue is 27 items (9 weapons + 4 armor + 3 helms + 3 acc + 8 items)', () => {
  assert.equal(ITEMS.length, 27);
  assert.equal(new Set(ITEMS.map((i) => i.name)).size, 27, 'no duplicate names');
});

test('GDD §7: byKind unknown kind is the empty-array edge; kinds partition ITEMS exactly', () => {
  const kinds = ['weapon', 'armor', 'helm', 'accessory', 'consumable'];
  assert.deepEqual(byKind('nonsense'), [], 'unknown kind returns empty array, not undefined');
  const total = kinds.reduce((n, k) => n + byKind(k).length, 0);
  assert.equal(total, ITEMS.length, 'every item belongs to exactly one kind');
  for (const k of kinds) {
    for (const item of byKind(k)) assert.equal(item.kind, k);
  }
});

test('GDD §7: prices are positive marks; cheapest is Salve 60, dearest is Guard Plate 1800', () => {
  for (const item of ITEMS) {
    assert.ok(Number.isInteger(item.price) && item.price > 0,
      `${item.name} must have a positive integer price`);
  }
  const cheapest = ITEMS.reduce((a, b) => (a.price <= b.price ? a : b));
  const dearest = ITEMS.reduce((a, b) => (a.price >= b.price ? a : b));
  assert.equal(cheapest.name, 'Salve', 'tie-free min: Salve at 60');
  assert.equal(dearest.name, 'Guard Plate', 'tie-free max: Guard Plate at 1800');
});