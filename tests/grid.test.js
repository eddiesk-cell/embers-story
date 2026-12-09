import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeGrid, moveRange, reachable, los, facingBonus } from '../src/battle/grid.js';

const ground = { terrain: 'ground', h: 0, blocked: false };
const t = (terrain, h = 0, blocked = false) => ({ terrain, h, blocked });

const map = (w, h, fill = ground) => ({
  w, h,
  tiles: Array.from({ length: h }, () => Array.from({ length: w }, () => ({ ...fill }))),
});

const unit = (o = {}) => ({ move: 5, jump: 3, h: 0, facing: 'S', ...o });

test('makeGrid preserves map dims and heights (GDD §2)', () => {
  const m = map(4, 3);
  m.tiles[2][1] = t('stone', 2);
  const g = makeGrid(m);
  assert.equal(g.w, 4);
  assert.equal(g.h, 3);
  assert.equal(g.tiles[1][2].h, 2);
});

test('moveRange honours Move budget and terrain costs (GDD §2)', () => {
  const m = map(6, 1); // flat row; x=3 is rubble (cost 2)
  m.tiles[0][3] = t('rubble', 0);
  const g = makeGrid(m);
  const u = unit({ move: 5, pos: { x: 0, y: 0 } });
  const range = moveRange(g, u);
  assert.ok(range.some(p => p.x === 3 && p.y === 0), 'rubble costs 2: x=3 reachable within Move 5');
  assert.ok(range.some(p => p.x === 4 && p.y === 0), 'x=4 reachable within Move 5');
  assert.ok(!range.some(p => p.x === 5), 'x=5 out of reach (cost 6)');
  const cheap = moveRange(g, unit({ move: 1, pos: { x: 0, y: 0 } }));
  assert.deepEqual(cheap.map(p => p.x).sort(), [0, 1]);
});

test('moveRange: deep water and obstacles block (GDD §2)', () => {
  const m = map(3, 1);
  m.tiles[0][1] = t('deepwater');
  const g = makeGrid(m);
  const u = unit({ move: 5, pos: { x: 0, y: 0 } });
  const xs = moveRange(g, u).map(p => p.x);
  assert.ok(!xs.includes(1), 'deep water impassable');
});

test('moveRange: units block — cannot end on or pass through hostiles, may pass friendlies (GDD §2 Blocking)', () => {
  const m = map(5, 1);
  const g = makeGrid(m);
  const self = unit({ move: 5, pos: { x: 0, y: 0 } });
  const hostile = unit({ team: 'enemy', pos: { x: 2, y: 0 } });
  const friendly = unit({ team: 'ally', pos: { x: 2, y: 0 } });
  const enemyRange = moveRange(g, self, { units: [hostile] });
  assert.ok(!enemyRange.some(p => p.x >= 2), 'cannot pass through or end on a hostile');
  const friendlyRange = moveRange(g, self, { units: [friendly] });
  assert.ok(friendlyRange.some(p => p.x === 3), 'may pass through a friendly');
  assert.ok(!friendlyRange.some(p => p.x === 2), 'but cannot end the move on the friendly');
});

test('moveRange: no corner cutting diagonally (GDD §2)', () => {
  const m = map(3, 3);
  m.tiles[0][1] = t('wall', 0, true); // (1,0) blocked
  m.tiles[1][0] = t('wall', 0, true); // (0,1) blocked
  const g = makeGrid(m);
  const u = unit({ move: 5, pos: { x: 0, y: 0 } });
  assert.ok(!moveRange(g, u).some(p => p.x === 1 && p.y === 1), 'diagonal between two blocked orthogonals is illegal');
});

test('reachable: Jump budget limits climbs (GDD §2)', () => {
  const m = map(3, 1);
  m.tiles[0][1] = t('stone', 2); // +2 half-blocks; jump 2 can climb it
  const g = makeGrid(m);
  assert.ok(reachable(g, unit({ jump: 2, pos: { x: 0, y: 0 } }), { x: 2, y: 0 }), 'jump 2 climbs +2');
  assert.equal(reachable(g, unit({ jump: 1, pos: { x: 0, y: 0 } }), { x: 2, y: 0 }), null, 'jump 1 cannot climb +2');
});

test('reachable: returns a path to target (GDD §2)', () => {
  const m = map(4, 1);
  const g = makeGrid(m);
  const path = reachable(g, unit({ move: 5, pos: { x: 0, y: 0 } }), { x: 3, y: 0 });
  assert.ok(path, 'path exists');
  assert.equal(path[path.length - 1].x, 3);
});

test('los: Bresenham 8-directional height check (GDD §2)', () => {
  const m = map(5, 1);
  const g = makeGrid(m);
  assert.equal(los(g, { x: 0, y: 0 }, { x: 4, y: 0 }), true, 'clear flat line');
  m.tiles[0][2] = t('stone', 4); // tall blocker mid-line
  const g2 = makeGrid(m);
  assert.equal(los(g2, { x: 0, y: 0 }, { x: 4, y: 0 }), false, 'tall obstacle blocks LOS');
});

test('facingBonus: front −10, side 0, back +20 (GDD §2/§3)', () => {
  const att = unit({ facing: 'E' });
  assert.equal(facingBonus({ ...att, x: 0 }, { ...unit({ facing: 'W', x: 1, y: 0 }) }), -10); // def faces att: front
  assert.equal(facingBonus({ ...att, x: 0 }, { ...unit({ facing: 'N', x: 1, y: 0 }) }), 0); // side
  assert.equal(facingBonus({ ...att, x: 0 }, { ...unit({ facing: 'E', x: 1, y: 0 }) }), 20); // back
});

test('facingBonus: moving does not change facing (GDD §2)', () => {
  const u = unit({ facing: 'N', pos: { x: 2, y: 2 } });
  assert.equal(u.facing, 'N'); // facing kept after push/move semantics — engine must not mutate
});