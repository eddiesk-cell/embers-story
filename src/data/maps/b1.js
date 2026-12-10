// m-data-maps-b1 — B1 tutorial skirmish: village outskirts, dawn (GDD §12 B1).
// Map 12x12. tiles[y][x].h in half-blocks (integers, GDD §2): ledge 4,5-6,5 h 2,
// haystacks 2,8 / 8,3 / 9,9 h 2 blocked, shallow water 10,6. heights[y][x] = tiles[y][x].h * 0.5
// (plain numbers, world units, ART §2); kinds[y][x] = ART §2 render kind (road->dirt, hay->sand,
// shallowwater->water). Party: Seryn 1,6; Tomas 1,7; Mother Heslop 0,6.
// Enemies: 3x Compact Soldier Lv1 at 8,4 / 9,6 / 7,9. Reward 300 marks / 120 EXP / 60 JP.
import { makeRng } from '../../core/rng.js';
import { PALETTE, grade } from '../../art/palette.js';

// shortcut: GDD §12 names terrain kinds only; terrain ids here follow src/battle/grid.js COST keys.
const TILE = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

// Reviewer rule: render kind per ART §2 (terrain.js reads {size, heights, kinds}).
const KIND = { road: 'dirt', stone: 'stone', hay: 'sand', shallowwater: 'water', deepwater: 'water', wood: 'dirt', bridge: 'dirt', rubble: 'stone', rock: 'stone', torch: 'stone', lava: 'lava', grass: 'grass', moss: 'moss', sand: 'sand' };

// Grassy village outskirts (ART §palette row B1: grass + dirt road); the road is a
// straight dirt path across the middle rows so it stays legible and walkable.
const tiles = Array.from({ length: 12 }, (_, y) =>
  Array.from({ length: 12 }, (_, x) => TILE(y >= 5 && y <= 6 ? 'road' : 'grass', 0, false)));

// GDD §12 verbatim tiles: [x,y] pairs. tiles[y][x].
for (let x = 4; x <= 6; x++) tiles[5][x] = TILE('stone', 2, false);
// Haystack obstacles: blocked, 2 half-blocks (jumpable per GDD §2).
for (const [x, y] of [[2, 8], [8, 3], [9, 9]]) tiles[y][x] = TILE('hay', 2, true);
// Shallow water, one tile at 10,6 (cost 3, swimmable with jump >= 4 per grid.js).
tiles[6][10] = TILE('shallowwater', 0, false);

// Palette bias per ART.md §1: warm dawn; raise ember-glow share (grade-b1 tint #ffdcb0, exp 1.15).
const palette = {
  road: PALETTE['sand-mid'], ledge: PALETTE['stone-mid'], hay: PALETTE['sand-light'],
  water: PALETTE['water-light'], emberGlow: PALETTE['ember-glow'], sun: PALETTE['sun-dawn'],
  grade: grade('b1'),
};

// Deterministic grass tint jitter (mulberry32 seed; GDD §12 "autoplay is reproducible").
const rng = makeRng(101);
for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) tiles[y][x].tint = rng.next();

export const B1 = {
  id: 'b1',
  size: [12, 12],
  w: 12, h: 12,
  tiles,
  heights: tiles.map(row => row.map(t => t.h * 0.5)),
  kinds: tiles.map(row => row.map(t => KIND[t.terrain])),
  terrain: 'grass',
  palette,
  partyStart: [
    { id: 'seryn', name: 'Seryn', job: 'Ashblade', start: { x: 1, y: 6 } },
    { id: 'tomas', name: 'Tomas', job: 'Ashblade', start: { x: 1, y: 7 } },
    { id: 'heslop', name: 'Mother Heslop', job: 'Emberwright', start: { x: 0, y: 6 } },
  ],
  enemies: [
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 1, n: 1, start: { x: 8, y: 4 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 1, n: 1, start: { x: 9, y: 6 } },
    { id: 'compact-soldier', name: 'Compact Soldier', lv: 1, n: 1, start: { x: 7, y: 5 } },
  ],
  objective: 'Defeat all enemies (guided, tutorial §11).',
  reward: { marks: 300, exp: 120, jp: 60 },
  after: 'Kestrel joins (Longshot). Tomas and Mother Heslop leave the party. Town hub unlocks.',
};

export default B1;