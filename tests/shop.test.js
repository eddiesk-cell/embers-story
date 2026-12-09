import { test } from 'node:test';
import assert from 'node:assert/strict';

const { STOCK, stockFor, price } = await import('../src/data/shop.js');

// GDD §10 shop stock table — verbatim item names per stage.
// Stock is CUMULATIVE: each stage includes all items from prior stages plus its own.
const stage1 = ['Iron Sword', 'Ash Bow', 'Knife', 'Hearthkeeper Staff',
  'Leather Jerkin', 'Cloth Robe', 'Leather Cap', 'Haste Band',
  'Salve', 'Mana Dew', 'Cleanse Balm', 'Cool Balm'];

const stage2Extra = ['Ember Sword', 'Longstrike Bow', 'Steel Axe', 'Ember Rod',
  'Ember Mail', 'Iron Helm', 'Ember Charm', 'Life Charm',
  'Greater Salve', 'Rekindling Ash'];

const stage3Extra = ['Frost Rod', 'Guard Plate', 'Cowl of Cinders',
  'Haste Root', 'Poison Ward'];

const stage4Extra = []; // After B4 adds nothing new to the cumulative pool beyond B3.

// Helper: get item names from stockFor result
function names(items) {
  return items.map((i) => i.name);
}

// GDD §10: After B1 — base stock (12 items).
test('GDD §10: stockFor(1) returns the exact After-B1 item list (12 items)', () => {
  const items = stockFor(1);
  assert.equal(items.length, stage1.length, 'stage 1 must have exactly 12 items');
  const s = names(items).sort();
  assert.deepEqual(s, [...stage1].sort(), 'stage 1 item names match GDD §10 table');
});

// GDD §10: After B2 — cumulative (stage1 + stage2 extras = 22 items).
test('GDD §10: stockFor(2) is cumulative — contains all stage-1 items plus stage-2 additions', () => {
  const items = stockFor(2);
  const s = names(items);
  for (const name of stage1) {
    assert.ok(s.includes(name), `stage 2 must still contain ${name} (cumulative)`);
  }
  for (const name of stage2Extra) {
    assert.ok(s.includes(name), `stage 2 must contain ${name} (newly unlocked)`);
  }
  assert.equal(items.length, stage1.length + stage2Extra.length,
    'stage 2 = stage1 + stage2Extra, no duplicates, no removals');
});

// GDD §10: After B3 — cumulative (stage1 + stage2 + stage3 extras).
test('GDD §10: stockFor(3) is cumulative — contains all prior stages plus stage-3 additions', () => {
  const items = stockFor(3);
  const s = names(items);
  for (const name of [...stage1, ...stage2Extra, ...stage3Extra]) {
    assert.ok(s.includes(name), `stage 3 must contain ${name}`);
  }
  assert.equal(items.length, stage1.length + stage2Extra.length + stage3Extra.length,
    'stage 3 = all prior + stage3Extra');
});

// GDD §10: After B4 — cumulative (same as B3 since B4 adds no new unique items).
test('GDD §10: stockFor(4) is cumulative — same pool as B3 (no new items after B4)', () => {
  const b3 = names(stockFor(3)).sort();
  const b4 = names(stockFor(4)).sort();
  assert.deepEqual(b4, b3, 'stage 4 stock equals stage 3 — cumulative, nothing removed');
});

// GDD §10: "Shop stock is cumulative and never removes an item once unlocked."
// Edge: stockFor(0) or stockFor(99) — out-of-range stages.
test('GDD §10: stockFor with out-of-range stage returns empty array (edge: 0, negative, very high)', () => {
  const zero = stockFor(0);
  assert.ok(Array.isArray(zero), 'stockFor(0) returns an array, not undefined');
  assert.equal(zero.length, 0, 'stage 0 has no stock');

  const neg = stockFor(-1);
  assert.equal(neg.length, 0, 'negative stage returns empty array');

  const high = stockFor(99);
  assert.ok(Array.isArray(high), 'stockFor(99) returns an array');
});

// GDD §10: "Selling: any owned item sells for 50% of its price, rounded down."
// Test price() with known items from §7.
test('GDD §10 selling: price() returns 50% rounded down for known items', () => {
  // Iron Sword price 240 → sell 120
  const ironSword = stockFor(1).find((i) => i.name === 'Iron Sword');
  assert.equal(price(ironSword, 0), 120, 'Iron Sword (240) sells for 120');

  // Salve price 60 → sell 30
  const salve = stockFor(1).find((i) => i.name === 'Salve');
  assert.equal(price(salve, 0), 30, 'Salve (60) sells for 30');

  // Knife price 120 → sell 60
  const knife = stockFor(1).find((i) => i.name === 'Knife');
  assert.equal(price(knife, 0), 60, 'Knife (120) sells for 60');
});

// GDD §10 selling edge: odd prices round down (not up).
test('GDD §10 selling: odd price rounds down — Leather Cap 90 → 45 (floor)', () => {
  // Leather Cap 90 → 45 (exact, not odd). Use a known odd price.
  // Actually all §7 prices are even. Use a synthetic item to test rounding.
  const fake = { name: 'Test', price: 101 };
  const result = price(fake, 0);
  assert.equal(result, 50, 'price 101 * 0.5 = 50.5 → floor = 50');
});

// GDD §10 selling edge: 0-price item sells for 0.
test('GDD §10 selling edge: zero price item sells for 0', () => {
  const fake = { name: 'Free', price: 0 };
  assert.equal(price(fake, 0), 0, 'zero-price item sells for 0');
});

// GDD §10: STOCK is exported as the full catalogue — must exist and be an array.
test('GDD §10: STOCK export exists and is a non-empty array of items with name and price', () => {
  assert.ok(Array.isArray(STOCK), 'STOCK is an array');
  assert.ok(STOCK.length > 0, 'STOCK is not empty');
  for (const item of STOCK) {
    assert.equal(typeof item.name, 'string', 'each STOCK entry has a string name');
    assert.equal(typeof item.price, 'number', 'each STOCK entry has a numeric price');
    assert.ok(item.price >= 0, 'each STOCK entry has a non-negative price');
  }
});

// GDD §10: stockFor returns items that exist in the STOCK catalogue.
test('GDD §10: every item returned by stockFor is found in STOCK (no phantom items)', () => {
  const stockNames = new Set(STOCK.map((i) => i.name));
  for (const stage of [1, 2, 3, 4]) {
    for (const item of stockFor(stage)) {
      assert.ok(stockNames.has(item.name),
        `stockFor(${stage}) returned ${item.name} which is not in STOCK`);
    }
  }
});