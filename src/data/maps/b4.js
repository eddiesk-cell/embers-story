// m-data-maps-b4 — B4 ruined chapel: ruins at night, torches, fireflies (GDD §12 B4).
// Map 15x15. tiles[y][x].h in half-blocks (integers, GDD §2): chapel floor H 0 inside walls
// x 3..11, y 2..12 with 3 broken-wall gaps. Rubble (cost 2) at 8 scattered tiles.
// 4 torch tiles (light, HP 20, removes 1 obstacle when attacked). 2 shallow puddles.
// Leader's dais at 7,3–8,3 h 2. heights[y][x] = h * 0.5 (plain numbers, world units, ART §2);
// kinds[y][x] = ART §2 render kind. Party: Seryn 7,13; Kestrel 6,14; Marrow 8,14; Ash 5,13; Vess 9,13.
// Enemies: Sister Ilyra Lv6 leader + 7 escorts. Objective: Defeat the leader.
// Reward 1800 marks / 2300 EXP / 450 JP. After: shop stage 4. No join.
import { makeRng } from '../../core/rng.js';
import { PALETTE, grade } from '../../art/palette.js';

// shortcut: GDD §12 names terrain kinds only; ids here follow src/battle/grid.js COST keys.
const TILE = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

// Reviewer rule: render kind per ART §2 (terrain.js reads {size, heights, kinds}).
const KIND = { grass: 'grass', dirt: 'dirt', stone: 'stone', moss: 'moss', sand: 'sand',
  water: 'water', lava: 'lava', road: 'dirt', hay: 'sand', wood: 'dirt', bridge: 'dirt',
  shallowwater: 'water', deepwater: 'water', rubble: 'stone', rock: 'stone', torch: 'stone' };

const tiles = Array.from({ length: 15 }, (_, y) =>
  Array.from({ length: 15 }, (_, x) => TILE('grass', 0, false)));

// Chapel floor h 0 inside walls x 3..11, y 2..12.
for (let y = 2; y <= 12; y++) for (let x = 3; x <= 11; x++) tiles[y][x] = TILE('stone', 0, false);

// Walls: x=3..11 at y=1 and y=13, plus y=2..12 at x=2 and x=12. South door: y=13 x=5..9 floor.
for (let x = 3; x <= 11; x++) { tiles[1][x] = TILE('stone', 2, true); tiles[13][x] = TILE('stone', 2, true); }
for (let y = 2; y <= 12; y++) { tiles[y][2] = TILE('stone', 2, true); tiles[y][12] = TILE('stone', 2, true); }
for (let x = 5; x <= 9; x++) tiles[13][x] = TILE('stone', 0, false);

// 3 broken-wall gaps (shortcut: GDD names 3 gaps, no coords; east wall + north).
for (const [gx, gy] of [[2, 7], [12, 7], [5, 1]]) tiles[gy][gx] = TILE('rubble', 1, false);

// 8 scattered rubble tiles (cost 2 per grid.js). Deterministic positions (shortcut: "scattered", no coords).
for (const [x, y] of [[4, 4], [10, 4], [4, 8], [10, 8], [6, 10], [8, 10], [6, 7], [8, 7]]) tiles[y][x] = TILE('rubble', 1, false);

// 4 torch tiles: emit light, HP 20, take out 1 obstacle each if attacked.
for (const [x, y] of [[3, 2], [11, 2], [3, 12], [11, 12]]) tiles[y][x] = { terrain: 'torch', h: 0, blocked: false, hp: 20, light: true };

// 2 shallow puddles (cost 3 per GDD §2).
tiles[6][5] = TILE('shallowwater', 0, false);
tiles[6][9] = TILE('shallowwater', 0, false);

// Leader's dais at 7,3–8,3, h 2.
tiles[3][7] = TILE('stone', 2, false);
tiles[3][8] = TILE('stone', 2, false);

const heights = tiles.map((row) => row.map((t) => t.h * 0.5));
const kinds = tiles.map((row) => row.map((t) => KIND[t.terrain]));

// Palette bias per ART.md §1: B4 night deep blue, torch-lit pools (#7080c0 tint, exp 0.8).
const palette = {
  stone: PALETTE['stone-mid'], moss: PALETTE['moss-dark'], wood: PALETTE['wood-dark'],
  rubble: PALETTE['stone-light'], torch: PALETTE['ember-glow'], water: PALETTE['water-mid'],
  sky: PALETTE['sky-night'], sun: PALETTE['sun-night'],
  grade: grade('b4'),
};

// Deterministic tint jitter (mulberry32 seed; GDD §12 "autoplay is reproducible").
const rng = makeRng(104);
for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) tiles[y][x].tint = rng.next();

export const B4 = {
  id: 'b4',
  size: [15, 15],
  w: 15, h: 15,
  tiles,
  heights,
  kinds,
  terrain: 'stone',
  palette,
  partyStart: [
    { id: 'seryn', name: 'Seryn', job: 'Ashblade', start: { x: 7, y: 13 } },
    { id: 'kestrel', name: 'Kestrel', job: 'Longshot', start: { x: 6, y: 14 } },
    { id: 'marrow', name: 'Marrow', job: 'Hearthkeeper', start: { x: 8, y: 14 } },
    { id: 'ash', name: 'Ash', job: 'Emberwright', start: { x: 5, y: 13 } },
    { id: 'vess', name: 'Vess', job: 'Silkcut', start: { x: 9, y: 13 } },
  ],
  enemies: [
    { id: 'sister-ilyra', name: 'Sister Ilyra', lv: 6, n: 1, start: { x: 7, y: 3 }, leader: true,
      hp: 90, mp: 70, pa: 44, ma: 74, pad: 38, mad: 62, spd: 15,
      abilities: ['Mend', 'Ember Bolt', 'Ward'] },
    { id: 'cinder-knight', name: 'Cinder Knight', lv: 5, n: 1, start: { x: 6, y: 4 } },
    { id: 'cinder-knight', name: 'Cinder Knight', lv: 5, n: 1, start: { x: 8, y: 4 } },
    { id: 'compact-crossbow', name: 'Compact Crossbow', lv: 4, n: 1, start: { x: 4, y: 6 } },
    { id: 'compact-crossbow', name: 'Compact Crossbow', lv: 4, n: 1, start: { x: 10, y: 6 } },
    { id: 'moss-toad', name: 'Moss Toad', lv: 4, n: 1, start: { x: 5, y: 9 } },
    { id: 'moss-toad', name: 'Moss Toad', lv: 4, n: 1, start: { x: 9, y: 9 } },
    { id: 'ash-wraith', name: 'Ash Wraith', lv: 5, n: 1, start: { x: 7, y: 10 } },
  ],
  objective: 'Defeat the leader — the battle ends the moment Sister Ilyra is KO\'d, regardless of escorts.',
  reward: { marks: 1800, exp: 2300, jp: 450 },
  after: 'Shop stock stage 4. No join.',
};

export default B4;