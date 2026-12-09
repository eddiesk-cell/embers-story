// Battle grid: heights, move range, pathfinding, LOS, facing (GDD §2) — ARCHITECTURE.md §src/battle/grid.js

const COST = { ground: 1, road: 1, stone: 1, wood: 1, grass: 1, bridge: 1, rubble: 2, rock: 2, fire: 1, lava: 1, shallowwater: 3, deepwater: Infinity };
// shortcut: shallow water swimmable with Swim or Jump>=4; Ch.1 units have no Swim.
const SWIM_MIN_JUMP = 4;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function makeGrid(map) {
  // Transpose [y][x] -> [x][y] so grid.tiles[x][y] is the tile at (x,y).
  const tiles = Array.from({ length: map.w }, (_, x) =>
    Array.from({ length: map.h }, (_, y) => ({ ...map.tiles[y][x] })));
  return { w: map.w, h: map.h, tiles };
}

const inside = (g, x, y) => x >= 0 && x < g.w && y >= 0 && y < g.h;

// Dijkstra over (move cost, jump used). Tiles indexed [x][y].
function dijkstra(grid, unit, env) {
  const units = new Map((env.units || []).map(u => [u.pos.x + ',' + u.pos.y, u]));
  const start = unit.pos.x + ',' + unit.pos.y;
  const best = new Map([[start, { move: 0, jump: 0, key: start, prev: null }]]);
  const frontier = [{ x: unit.pos.x, y: unit.pos.y }];
  while (frontier.length) {
    const cur = frontier.shift();
    const curKey = cur.x + ',' + cur.y;
    const curState = best.get(curKey);
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inside(grid, nx, ny)) continue;
      const key = nx + ',' + ny;
      const tile = grid.tiles[nx][ny];
      if (tile.blocked || tile.terrain === 'deepwater') continue;
      const occupant = units.get(key);
      const team = unit.team || 'ally';
      if (occupant && occupant !== unit && (occupant.team || 'ally') !== team) continue;
      if (dx !== 0 && dy !== 0 && (grid.tiles[cur.x + dx][cur.y].blocked || grid.tiles[cur.x][cur.y + dy].blocked)) continue;
      let cost = COST[tile.terrain] ?? 1;
      if (tile.terrain === 'shallowwater' && !(unit.jump >= SWIM_MIN_JUMP || unit.swim)) continue;
      const dh = tile.h - grid.tiles[cur.x][cur.y].h;
      if (Math.max(dh, 0) > unit.jump) continue;
      if (-dh > unit.jump) continue;
      const move = curState.move + cost;
      const jump = curState.jump + Math.max(dh, 0);
      if (move > unit.move || jump > unit.jump) continue;
      const prevBest = best.get(key);
      if (prevBest && prevBest.move <= move && prevBest.jump <= jump) continue;
      best.set(key, { move, jump, key, prev: curKey });
      frontier.push({ x: nx, y: ny });
    }
  }
  return { best, units, start };
}

export function moveRange(grid, unit, env = {}) {
  const team = unit.team || 'ally';
  const { best, units, start } = dijkstra(grid, unit, env);
  const out = [];
  for (const key of best.keys()) {
    if (key !== start && units.has(key)) continue;
    const [x, y] = key.split(',').map(Number);
    out.push({ x, y });
  }
  return out;
}

export function reachable(grid, unit, tgt, env = {}) {
  const { best } = dijkstra(grid, unit, env);
  let key = tgt.x + ',' + tgt.y;
  let state = best.get(key);
  if (!state) return null;
  const path = [];
  while (state) {
    const [x, y] = state.key.split(',').map(Number);
    path.push({ x, y });
    state = state.prev ? best.get(state.prev) : null;
  }
  return path.reverse();
}

export function los(grid, a, b) {
  let x0 = a.x, y0 = a.y;
  const dx = Math.abs(b.x - x0), dy = Math.abs(b.y - y0);
  const sx = x0 < b.x ? 1 : -1, sy = y0 < b.y ? 1 : -1;
  let err = dx - dy;
  const hA = grid.tiles[a.x][a.y].h, hB = grid.tiles[b.x][b.y].h;
  while (x0 !== b.x || y0 !== b.y) {
    const e2 = 2 * err;
    if (e2 > dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
    if (x0 === b.x && y0 === b.y) break;
    const t = grid.tiles[x0][y0];
    if (t.blocked || t.h > Math.max(hA, hB)) return false;
  }
  return true;
}

const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };

export function facingBonus(att, def) {
  if (def.facing === OPP[att.facing]) return -10;
  if (def.facing === att.facing) return 20;
  return 0;
}