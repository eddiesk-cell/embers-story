// src/data/items.js — GDD §7 equipment catalogue, numbers verbatim.
const ITEMS = [
  { id: 'iron-sword', kind: 'weapon', name: 'Iron Sword', slot: 'Sword', jobs: ['Ashblade', 'Silkcut'], rngMin: 1, rngMax: 1, pow: 100, el: 'Neutral', notes: [], price: 240 },
  { id: 'ember-sword', kind: 'weapon', name: 'Ember Sword', slot: 'Sword', jobs: ['Ashblade', 'Silkcut'], rngMin: 1, rngMax: 1, pow: 130, el: 'Fire', notes: ['+10 power vs Ice targets'], price: 1400 },
  { id: 'ash-bow', kind: 'weapon', name: 'Ash Bow', slot: 'Bow', jobs: ['Longshot', 'Silkcut'], rngMin: 2, rngMax: 5, pow: 100, el: 'Neutral', notes: [], price: 260 },
  { id: 'longstrike-bow', kind: 'weapon', name: 'Longstrike Bow', slot: 'Bow', jobs: ['Longshot', 'Silkcut'], rngMin: 3, rngMax: 6, pow: 125, el: 'Neutral', notes: ['min range 3'], price: 1500 },
  { id: 'hearthkeeper-staff', kind: 'weapon', name: 'Hearthkeeper Staff', slot: 'Staff', jobs: ['Hearthkeeper'], rngMin: 1, rngMax: 4, pow: 80, el: 'Holy', notes: ['+15% heal power when worn by Hearthkeeper'], price: 300 },
  { id: 'ember-rod', kind: 'weapon', name: 'Ember Rod', slot: 'Rod', jobs: ['Emberwright', 'Hearthkeeper'], rngMin: 1, rngMax: 5, pow: 90, el: 'Fire', notes: ['Ember abilities cost 2 less MP'], price: 1200 },
  { id: 'frost-rod', kind: 'weapon', name: 'Frost Rod', slot: 'Rod', jobs: ['Emberwright', 'Hearthkeeper'], rngMin: 1, rngMax: 5, pow: 90, el: 'Ice', notes: ['Ice abilities cost 2 less MP'], price: 1200 },
  { id: 'knife', kind: 'weapon', name: 'Knife', slot: 'Knife', jobs: ['all'], rngMin: 1, rngMax: 1, pow: 70, el: 'Neutral', notes: ['+2 Speed when equipped'], price: 120 },
  { id: 'steel-axe', kind: 'weapon', name: 'Steel Axe', slot: 'Axe', jobs: ['Ashblade'], rngMin: 1, rngMax: 1, pow: 145, el: 'Neutral', notes: ['−3 Speed'], price: 900 },

  { id: 'cloth-robe', kind: 'armor', name: 'Cloth Robe', slot: 'Armor', jobs: ['Hearthkeeper', 'Emberwright'], pad: 4, mad: 14, notes: [], price: 180 },
  { id: 'leather-jerkin', kind: 'armor', name: 'Leather Jerkin', slot: 'Armor', jobs: ['Ashblade', 'Longshot', 'Silkcut'], pad: 14, mad: 6, notes: [], price: 220 },
  { id: 'ember-mail', kind: 'armor', name: 'Ember Mail', slot: 'Armor', jobs: ['all'], pad: 18, mad: 10, notes: ['Immune to Burn'], price: 1600 },
  { id: 'guard-plate', kind: 'armor', name: 'Guard Plate', slot: 'Armor', jobs: ['Ashblade', 'Hearthkeeper'], pad: 26, mad: 12, notes: ['−1 Move'], price: 1800 },

  { id: 'leather-cap', kind: 'helm', name: 'Leather Cap', slot: 'Helm', jobs: ['all'], pad: 3, mad: 3, notes: [], price: 90 },
  { id: 'iron-helm', kind: 'helm', name: 'Iron Helm', slot: 'Helm', jobs: ['Ashblade', 'Hearthkeeper'], pad: 7, mad: 5, notes: [], price: 350 },
  { id: 'cowl-of-cinders', kind: 'helm', name: 'Cowl of Cinders', slot: 'Helm', jobs: ['Emberwright', 'Hearthkeeper'], pad: 4, mad: 12, notes: ['+1 Jump'], price: 1100 },

  { id: 'haste-band', kind: 'accessory', name: 'Haste Band', slot: 'Acc', jobs: ['all'], effect: '+3 Speed', price: 400 },
  { id: 'ember-charm', kind: 'accessory', name: 'Ember Charm', slot: 'Acc', jobs: ['all'], effect: 'Fire damage +15%', price: 900 },
  { id: 'life-charm', kind: 'accessory', name: 'Life Charm', slot: 'Acc', jobs: ['all'], effect: '+15% max HP', price: 850 },

  { id: 'salve', kind: 'consumable', name: 'Salve', heal: 60, price: 60 },
  { id: 'greater-salve', kind: 'consumable', name: 'Greater Salve', heal: 160, price: 200 },
  { id: 'mana-dew', kind: 'consumable', name: 'Mana Dew', mp: 20, price: 120 },
  { id: 'cleanse-balm', kind: 'consumable', name: 'Cleanse Balm', removes: 'all-bad', price: 100 },
  { id: 'rekindling-ash', kind: 'consumable', name: 'Rekindling Ash', reviveHpPct: 50, price: 500 },
  { id: 'cool-balm', kind: 'consumable', name: 'Cool Balm', removes: 'burn', price: 70 },
  { id: 'haste-root', kind: 'consumable', name: 'Haste Root', status: 'haste', price: 150 },
  { id: 'poison-ward', kind: 'consumable', name: 'Poison Ward', removes: 'poison', price: 80 },
];

for (const c of ITEMS.filter((i) => i.kind === 'consumable')) {
  c.isAction = true;
  c.rngMin = 1;
  c.rngMax = 6;
  c.ignoresHeight = true;
  c.ignoresCover = true;
}

export { ITEMS };

export function byKind(kind) {
  return ITEMS.filter((i) => i.kind === kind);
}