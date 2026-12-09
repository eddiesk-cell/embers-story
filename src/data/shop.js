// src/data/shop.js — GDD §10 shop stock stages. Cumulative pool, never removes unlocked items.
// price() is the sell value (GDD §10: 50% of price, rounded down); rep unused.
import { ITEMS } from './items.js';

const STAGE1 = ['Iron Sword', 'Ash Bow', 'Knife', 'Hearthkeeper Staff',
  'Leather Jerkin', 'Cloth Robe', 'Leather Cap', 'Haste Band',
  'Salve', 'Mana Dew', 'Cleanse Balm', 'Cool Balm'];
const STAGE2 = ['Ember Sword', 'Longstrike Bow', 'Steel Axe', 'Ember Rod',
  'Ember Mail', 'Iron Helm', 'Ember Charm', 'Life Charm',
  'Greater Salve', 'Rekindling Ash'];
const STAGE3 = ['Frost Rod', 'Guard Plate', 'Cowl of Cinders',
  'Haste Root', 'Poison Ward'];

const byName = new Map(ITEMS.map((i) => [i.name, i]));

function itemsFor(names) {
  return names.filter((n) => byName.has(n)).map((n) => byName.get(n));
}

export const STOCK = [...ITEMS];
const CUMULATIVE = [
  itemsFor(STAGE1),
  itemsFor([...STAGE1, ...STAGE2]),
  itemsFor([...STAGE1, ...STAGE2, ...STAGE3]),
];

// GDD §10: cumulative pool; stages 3 and 4 share the same pool.
export function stockFor(stage) {
  return stage >= 1 ? [...CUMULATIVE[Math.min(stage, 3) - 1]] : [];
}

export function price(item) {
  return Math.floor(item.price / 2);
}