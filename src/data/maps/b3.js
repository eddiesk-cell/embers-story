// m-data-maps-b3 — B3 river crossing: river ford + bridge, dusk (GDD §12 B3, STORY §B3).
// Map 14x14. River x 6..7: deep water (blocked) except bridge y 4..5, ford y 10..11 (cost 3).
// West bank H 1, east H 2. 4 rock obstacles. Party: Seryn 1,7; Kestrel 0,7; Marrow 0,8;
// guest Wren 2,7. Enemies: 7 (Compact Soldier/Crossbow Lv4, Cinder Knight Lv5, War-priest Lv4).
// Protect the guest. Reward 1100 marks / 900 EXP / 260 JP. After: Ash joins; shop stage 3.
import { makeRng } from '../../core/rng.js';
import { PALETTE, grade } from '../../art/palette.js';

// shortcut: GDD §12 names terrain kinds only; ids here follow src/battle/grid.js COST keys.
const TILE = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

// GDD §2 heights in half-blocks (integers); renderer heights = h * 0.5 world units (ART §2).
const tiles = Array.from({ length: 14 }, (_, y) =>
  Array.from({ length: 14 }, (_, x) => TILE('grass', x < 6 ? 1 : 2, false)));

// River: deep water x 6..7, blocked (cost 9 per grid.js).
for (let y = 0; y < 14; y++) for (let x = 6; x <= 7; x++) tiles[y][x] = TILE('water', 0, true);
// Bridge across the river at y 4..5.
for (let x = 6; x <= 7; x++) tiles[4][x] = TILE('wood', 1, false);
for (let x = 6; x <= 7; x++) tiles[5][x] = TILE('wood', 1, false);
// Ford: shallow water y 10..11 across the river (cost 3, swimmable with jump >= 4).
for (let x = 6; x <= 7; x++) {
  tiles[10][x] = TILE('shallowwater', 0, false);
  tiles[11][x] = TILE('shallowwater', 0, false);
}

// 4 rock obstacles (blocked; height 2 half-blocks for drawing).
for (const [x, y] of [[2, 3], [3, 11], [9, 2], [12, 6]]) tiles[y][x] = TILE('stone', 2, true);

const heights = tiles.map((row) => row.map((t) => t.h * 0.5));
// ART §2 render look per tile (src/render/terrain.js reads {size, heights, kinds}).
const KINDS = { grass: 'grass', dirt: 'dirt', stone: 'stone', moss: 'moss', sand: 'sand',
  water: 'water', lava: 'lava', road: 'dirt', hay: 'sand', wood: 'dirt',
  shallowwater: 'water', deepwater: 'water', rubble: 'stone', rock: 'stone', torch: 'stone' };
const kinds = tiles.map((row) => row.map((t) => KINDS[t.terrain]));

// Palette bias per ART.md §1: dusk grade (grade-b3 tint #ffb090, exp 0.95, fog 0.015).
const palette = {
  grass: PALETTE['ground-dusk'], water: PALETTE['water-mid'], wood: PALETTE['wood-mid'],
  stone: PALETTE['stone-mid'], rock: PALETTE['stone-light'], sun: PALETTE['sun-dusk'],
  grade: grade('b3'),
};

// Deterministic tint jitter (mulberry32 seed; GDD §12 "autoplay is reproducible").
const rng = makeRng(103);
for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) tiles[y][x].tint = rng.next();

export const B3 = {
  id: 'b3',
  size: [14, 14],
  w: 14, h: 14,
  tiles,
  heights,
  kinds,
  terrain: 'grass',
  palette,
  partyStart: [
    { id: 'seryn', name: 'Seryn', job: 'Ashblade', start: { x: 1, y: 7 } },
    { id: 'kestrel', name: 'Kestrel', job: 'Longshot', start: { x: 0, y: 7 } },
    { id: 'marrow', name: 'Marrow', job: 'Hearthkeeper', start: { x: 0, y: 8 } },
    { id: 'wren', name: 'Wren', job: 'Guest', start: { x: 2, y: 7 }, guest: true,
      move: 5, jump: 2, hp: 60, attacks: false },
  ],
  // Spare starts: every tile of the party-spread rectangle 0,6-1,9 not used by a
  // named member (row order); the battle scene places recruits here.
  spareStarts: [
    { x: 0, y: 6 }, { x: 0, y: 9 },
    { x: 1, y: 6 }, { x: 1, y: 8 }, { x: 1, y: 9 },
  ],
  enemies: [
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 4, n: 1, start: { x: 10, y: 3 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 4, n: 1, start: { x: 11, y: 7 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 4, n: 1, start: { x: 10, y: 11 } },
    { id: 'compact-crossbow', name: 'Compact Crossbow', lv: 4, n: 1, start: { x: 12, y: 4 } },
    { id: 'compact-crossbow', name: 'Compact Crossbow', lv: 4, n: 1, start: { x: 12, y: 10 } },
    { id: 'cinder-knight', name: 'Cinder Knight', lv: 5, n: 1, start: { x: 11, y: 8 } },
    { id: 'compact-war-priest', name: 'Compact War-priest', lv: 4, n: 1, start: { x: 12, y: 8 } },
  ],
  objective: 'Protect the guest (Wren) — lose if the guest is KO\'d. Defeat all enemies to win. '
    + 'Wren may move 3 tiles per turn toward the east-bank exit at 13,7; reaching it wins '
    + 'immediately if all enemies are also defeated.',
  reward: { marks: 1100, exp: 900, jp: 260 },
  after: 'Ash joins (Emberwright). Shop stock stage 3.',
};

export default B3;