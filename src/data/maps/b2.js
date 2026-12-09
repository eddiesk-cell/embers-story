// m-data-maps-b2 — B2 forest ravine: mossy ravine, noon, god-rays (GDD §12 B2).
// Map 13x13. Trench depth 3 half-blocks along y=6, x=2..10; walls both sides (y=5, y=7 H 3);
// slopes H 1 at x=2 and x=10; mossy ground H 0-2 elsewhere; 6 tree obstacles.
// Party: Seryn 1,2; Kestrel 0,3; Tomas/Mother Heslop 0,1 / 0,2. Enemies per GDD §12.
// Reward 700 marks / 300 EXP / 150 JP. After: shop stage 2, Marrow joins.
import { makeRng } from '../../core/rng.js';
import { PALETTE, grade } from '../../art/palette.js';

// shortcut: GDD §12 names terrain kinds only; terrain ids here follow src/battle/grid.js COST keys.
const TILE = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

const tiles = Array.from({ length: 13 }, (_, y) =>
  Array.from({ length: 13 }, (_, x) => TILE('grass', 0, false)));

// Mossy ground H 0-2 elsewhere: deterministic height jitter (mulberry32, per GDD §12 reproducibility).
const rng = makeRng(102);
for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
  tiles[y][x].h = 0.5 * (1 + rng.int(4));
}
// Ravine trench: depth 3 (h 3.0 walls at y=5 and y=7), floor y=6 x=2..10 at H 0 (deepwater).
for (let x = 2; x <= 10; x++) {
  tiles[6][x] = TILE('deepwater', 0, false);
  tiles[5][x] = TILE('stone', 3.0, false);
  tiles[7][x] = TILE('stone', 3.0, false);
}
// Slopes H 1 at the crossable ends x=2 and x=10 (wall rows).
tiles[5][2] = TILE('stone', 1.0, false);
tiles[5][10] = TILE('stone', 1.0, false);
tiles[7][2] = TILE('stone', 1.0, false);
tiles[7][10] = TILE('stone', 1.0, false);
// 6 tree obstacles, blocked, height 2.0 (jumpable per GDD §2).
for (const [x, y] of [[3, 2], [8, 1], [11, 4], [2, 10], [11, 8], [4, 12]]) tiles[y][x] = TILE('wood', 2.0, true);

// Palette bias per ART.md §1: B2 noon cool-green, raise moss-* (#cfe8d8 tint, exp 1.0).
const palette = {
  grass: PALETTE['moss-mid'], stone: PALETTE['stone-mid'], wood: PALETTE['wood-mid'],
  water: PALETTE['water-mid'], moss: PALETTE['moss-light'], sun: PALETTE['sun-noon'],
  grade: grade('b2'),
};

export const B2 = {
  id: 'b2',
  size: [13, 13],
  w: 13, h: 13,
  tiles,
  heights: tiles,
  terrain: 'grass',
  palette,
  partyStart: [
    { id: 'seryn', name: 'Seryn', job: 'Ashblade', start: { x: 1, y: 2 } },
    { id: 'kestrel', name: 'Kestrel', job: 'Longshot', start: { x: 0, y: 3 } },
    { id: 'tomas', name: 'Tomas', job: 'Ashblade', start: { x: 0, y: 1 } },
    { id: 'heslop', name: 'Mother Heslop', job: 'Hearthkeeper', start: { x: 0, y: 2 } },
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