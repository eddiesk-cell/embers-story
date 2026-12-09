// m-data-maps-b5 — B5 Ember gate: burning fortress gate, firelight (GDD §12 B5).
// Map 16x16. Gate plaza H 0. Lava band y 12..13 at x 3..5 and x 10..12 (enter = Burn).
// Raised flanks H 3 at x 0..2 and x 13..15, y 4..11; 2-step ramps at y = 8 (H 0 → 1 → 2 → 3).
// heights = plain numbers (h * 0.5 world units); kinds = ART §2 render look per tile.
// Gate wall obstacle 7,0–8,0. Boss at 7,2 on H 2 dais. 6 pillar obstacles.
// Party: Seryn 7,15; Kestrel 6,15; Marrow 8,15; Ash 9,15; Vess 5,15.
// 9 enemies: the Hollow Warden boss Lv10 7,2; 2x Cinder Knight Lv7; 2x Ember Sentinel Lv7;
// 2x Ash Wraith Lv7; 2x Compact Soldier Lv6. Reward 3000/1600/800 + boss drop 600.
// After: Chapter 1 ends. No join.
import { makeRng } from '../../core/rng.js';
import { PALETTE, grade } from '../../art/palette.js';

const TILE = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

// shortcut: GDD names terrain kinds only; ids follow src/battle/grid.js COST keys.
const tiles = Array.from({ length: 16 }, (_, y) =>
  Array.from({ length: 16 }, (_, x) => TILE('ground', 0, false)));

// Raised flanks H 3 at x 0..2 and x 13..15, y 4..11 (GDD §12 B5).
for (let y = 4; y <= 11; y++) {
  for (let x = 0; x <= 2; x++) tiles[y][x] = TILE('stone', 3, false);
  for (let x = 13; x <= 15; x++) tiles[y][x] = TILE('stone', 3, false);
}

// 2-step ramps at y = 8 (H 0 → 1 → 2 → 3): 2,8 H 1, 1,8 H 2, 0,8 H 3 (flank).
// Mirrored: 13,8 H 1, 14,8 H 2, 15,8 H 3.
tiles[8][2] = TILE('stone', 1, false);
tiles[8][1] = TILE('stone', 2, false);
tiles[8][0] = TILE('stone', 3, false);
tiles[8][13] = TILE('stone', 1, false);
tiles[8][14] = TILE('stone', 2, false);
tiles[8][15] = TILE('stone', 3, false);

// Lava band y 12..13 at x 3..5 and x 10..12 (enter = Burn).
for (const x of [3, 4, 5, 10, 11, 12]) {
  tiles[12][x] = TILE('lava', 0, false);
  tiles[13][x] = TILE('lava', 0, false);
}

// Boss dais H 2 at 7,2–8,2.
tiles[2][7] = TILE('stone', 2, false);
tiles[2][8] = TILE('stone', 2, false);

// Gate wall obstacle at 7,0–8,0 (blocked, jumpable height 2).
tiles[0][7] = TILE('stone', 2, true);
tiles[0][8] = TILE('stone', 2, true);

// 6 pillar obstacles (blocked, height 2).
for (const [x, y] of [[4, 4], [11, 4], [4, 8], [11, 8], [6, 10], [9, 10]]) {
  tiles[y][x] = TILE('stone', 2, true);
}

const heights = tiles.map((row) => row.map((t) => t.h * 0.5));
// ART §2 render look per tile (src/render/terrain.js reads {size, heights, kinds}).
const KINDS = { grass: 'grass', dirt: 'dirt', stone: 'stone', moss: 'moss', sand: 'sand',
  water: 'water', lava: 'lava', road: 'dirt', hay: 'sand', wood: 'dirt', ground: 'stone',
  shallowwater: 'water', deepwater: 'water', rubble: 'stone', rock: 'stone', torch: 'stone' };
const kinds = tiles.map((row) => row.map((t) => KINDS[t.terrain]));

// Palette per ART.md §1: B5 firelit gate — red-orange, lava-lit #ff9060.
const palette = {
  ground: PALETTE['ground-fire'], stone: PALETTE['stone-mid'], lava: PALETTE['lava-mid'],
  gate: PALETTE['stone-light'], sun: PALETTE['sun-fire'],
  grade: grade('b5'),
};

// Deterministic tint jitter (mulberry32 seed; GDD §12 "autoplay is reproducible").
const rng = makeRng(105);
for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) tiles[y][x].tint = rng.next();

export const B5 = {
  id: 'b5',
  size: [16, 16],
  w: 16, h: 16,
  tiles,
  heights,
  kinds,
  terrain: 'ground',
  palette,
  partyStart: [
    { id: 'seryn', name: 'Seryn', job: 'Ashblade', start: { x: 7, y: 15 } },
    { id: 'kestrel', name: 'Kestrel', job: 'Longshot', start: { x: 6, y: 15 } },
    { id: 'marrow', name: 'Marrow', job: 'Hearthkeeper', start: { x: 8, y: 15 } },
    { id: 'ash', name: 'Ash', job: 'Emberwright', start: { x: 9, y: 15 } },
    { id: 'vess', name: 'Vess', job: 'Silkcut', start: { x: 5, y: 15 } },
  ],
  enemies: [
    { id: 'hollow-warden', name: 'the Hollow Warden', lv: 10, n: 1, boss: true, start: { x: 7, y: 2 } },
    { id: 'cinder-knight', name: 'Cinder Knight', lv: 7, n: 1, start: { x: 6, y: 4 } },
    { id: 'cinder-knight', name: 'Cinder Knight', lv: 7, n: 1, start: { x: 8, y: 4 } },
    { id: 'ember-sentinel', name: 'Ember Sentinel', lv: 7, n: 1, start: { x: 5, y: 9 } },
    { id: 'ember-sentinel', name: 'Ember Sentinel', lv: 7, n: 1, start: { x: 9, y: 9 } },
    { id: 'ash-wraith', name: 'Ash Wraith', lv: 7, n: 1, start: { x: 3, y: 11 } },
    { id: 'ash-wraith', name: 'Ash Wraith', lv: 7, n: 1, start: { x: 11, y: 11 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 6, n: 1, start: { x: 7, y: 10 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 6, n: 1, start: { x: 7, y: 11 } },
  ],
  objective: 'Defeat the boss — the Hollow Warden. Escorts may live or die. '
    + 'Losing all party members loses the battle.',
  reward: { marks: 3000, exp: 1600, jp: 800, bossDrop: 600 },
  after: 'Chapter 1 ends. No join.',
};

export default B5;