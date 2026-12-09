// m-data-maps-b2 — B2 forest ravine: mossy ravine, noon, god-rays (GDD §12 B2).
// Map 13x13. Trench depth 3 half-blocks along y=6, x=2..10; walls both sides (y=5, y=7 h 3);
// slopes h 1 at x=2 and x=10; mossy ground h 0-2 elsewhere; 6 tree obstacles.
// Party: Seryn 1,2; Kestrel 0,3 only (Tomas stays in town, Heslop fought B1 only — GDD §4).
// Reward 700 marks / 300 EXP / 150 JP. After: shop stage 2, Marrow joins.
import { makeRng } from '../../core/rng.js';
import { PALETTE, grade } from '../../art/palette.js';

// shortcut: GDD §12 names terrain kinds only; terrain ids here follow src/battle/grid.js COST keys.
const TILE = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

const KIND = { grass: 'grass', dirt: 'dirt', stone: 'stone', wood: 'dirt', moss: 'moss', sand: 'sand', road: 'dirt', hay: 'sand', shallowwater: 'water', deepwater: 'water', rubble: 'stone', rock: 'stone', torch: 'stone', lava: 'lava' };

// h is in half-blocks (integers); heights[] world units (h * 0.5); kinds[] per ART §2 render look.
const tiles = Array.from({ length: 13 }, (_, y) =>
  Array.from({ length: 13 }, (_, x) => TILE('grass', 0, false)));
const heights = Array.from({ length: 13 }, (_, y) =>
  Array.from({ length: 13 }, (_, x) => 0));
const kinds = Array.from({ length: 13 }, (_, y) =>
  Array.from({ length: 13 }, (_, x) => 'grass'));

const setTile = (x, y, terrain, h, blocked = false) => {
  tiles[y][x] = TILE(terrain, h, blocked);
  heights[y][x] = h * 0.5;
  kinds[y][x] = KIND[terrain] ?? 'grass';
};

// Mossy ground h 0-2 elsewhere: deterministic jitter (mulberry32, per GDD §12 reproducibility).
const rng = makeRng(102);
for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
  setTile(x, y, 'moss', rng.int(3));
}
// Ravine trench: depth 3 (h 3 walls at y=5 and y=7), floor y=6 x=2..10 h 0, dry ground.
for (let x = 2; x <= 10; x++) {
  setTile(x, 6, 'grass', 0);
  setTile(x, 5, 'stone', 3);
  setTile(x, 7, 'stone', 3);
}
// Slopes h 1 at the crossable ends x=2 and x=10 (wall rows).
setTile(2, 5, 'stone', 1);
setTile(10, 5, 'stone', 1);
setTile(2, 7, 'stone', 1);
setTile(10, 7, 'stone', 1);
// 6 tree obstacles, blocked, h 2 (jumpable per GDD §2).
for (const [x, y] of [[3, 2], [8, 1], [11, 4], [2, 10], [11, 8], [4, 12]]) setTile(x, y, 'wood', 2, true);

// Palette bias per ART.md §1: B2 noon cool-green, raise moss-* (#cfe8d8 tint, exp 1.0).
const palette = {
  grass: PALETTE['moss-mid'], stone: PALETTE['stone-mid'], wood: PALETTE['wood-mid'],
  moss: PALETTE['moss-light'], sun: PALETTE['sun-noon'],
  grade: grade('b2'),
};

export const B2 = {
  id: 'b2',
  size: [13, 13],
  w: 13, h: 13,
  tiles,
  heights,
  kinds,
  terrain: 'grass',
  palette,
  partyStart: [
    { id: 'seryn', name: 'Seryn', job: 'Ashblade', start: { x: 1, y: 2 } },
    { id: 'kestrel', name: 'Kestrel', job: 'Longshot', start: { x: 0, y: 3 } },
  ],
  // Unused tiles of the "0,1-1,4" party range (row order), for scene-placed recruits.
  spareStarts: [
    { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 4 },
    { x: 1, y: 1 }, { x: 1, y: 3 }, { x: 1, y: 4 },
  ],
  enemies: [
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 2, n: 1, start: { x: 4, y: 8 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 2, n: 1, start: { x: 8, y: 8 } },
    { id: 'compact-crossbow', name: 'Compact Crossbow', lv: 2, n: 1, start: { x: 3, y: 10 } },
    { id: 'compact-crossbow', name: 'Compact Crossbow', lv: 2, n: 1, start: { x: 9, y: 10 } },
    { id: 'emberwolf', name: 'Emberwolf', lv: 3, n: 1, start: { x: 6, y: 11 } },
    { id: 'moss-toad', name: 'Moss Toad', lv: 2, n: 1, start: { x: 6, y: 3 } },
  ],
  objective: 'Defeat all enemies.',
  reward: { marks: 700, exp: 300, jp: 150 },
  after: 'Shop stock stage 2. Marrow joins (Hearthkeeper).',
};

export default B2;