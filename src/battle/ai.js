// m-battle-ai — Enemy AI: aggro, target scoring, movement, ability choice (GDD §2,§8,§12).
// Exports exactly: chooseAction(state, enemy) -> { kind: 'move'|'attack'|'ability'|'wait', ... }.
import { moveRange, reachable } from './grid.js';
import { canAct } from './actions.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const inBand = (d, ab, unit) => d >= (ab.rngMin ?? unit.rngMin ?? 1) && d <= (ab.rngMax ?? unit.rngMax ?? unit.rng ?? 1);
const alive = (u) => (u.hp ?? 0) > 0;

// GDD §2: build a grid from state.map; blocked pairs -> blocked tiles.
function gridFor(state) {
  const map = state.map;
  if (!map) return null;
  if (!map.tiles) {
    const blocked = new Set((map.blocked || []).map(([x, y]) => x + ',' + y));
    map.tiles = Array.from({ length: map.h }, (_, y) =>
      Array.from({ length: map.w }, (_, x) => ({ terrain: 'ground', h: map.height ? map.height(x, y) : 0, blocked: blocked.has(x + ',' + y) })));
  }
  const g = { w: map.w, h: map.h, tiles: Array.from({ length: map.w }, (_, x) => Array.from({ length: map.h }, (_, y) => map.tiles[y][x])) };
  for (let x = 0; x < map.w; x++) for (let y = 0; y < map.h; y++) g.tiles[x][y] = { ...g.tiles[x][y] };
  return g;
}

// Dijkstra env for grid.js: units need pos/team; hostiles block the path (GDD §2).
function envFor(state, enemy, grid) {
  const units = state.units.filter((u) => u !== enemy && alive(u))
    .map((u) => ({ ...u, pos: { x: u.x, y: u.y }, team: u.side === enemy.side ? 'ally' : 'enemy' }));
  return { units, grid, w: grid.w, h: grid.h, tiles: grid.tiles };
}

// GDD §8 target scoring: nearest living unit, ties broken deterministically by (x,y).
function nearest(state, enemy) {
  let best = null;
  for (const u of state.units) {
    if (u === enemy || !alive(u) || u.side === enemy.side) continue;
    const d = dist(enemy, u);
    if (!best || d < best.d || (d === best.d && (u.x < best.u.x || (u.x === best.u.x && u.y < best.u.y)))) best = { u, d };
  }
  return best;
}

// GDD §2: pick a reachable tile minimising distance to (tx,ty); prefer the target tile itself.
function stepToward(state, enemy, grid, tx, ty) {
  const env = envFor(state, enemy, grid);
  const cells = moveRange(grid, { ...enemy, pos: { x: enemy.x, y: enemy.y }, team: 'ally' }, env);
  let best = null;
  for (const t of cells) {
    const d = Math.abs(t.x - tx) + Math.abs(t.y - ty);
    if (!best || d < best.d) best = { t, d };
  }
  return best && dist(enemy, best.t) > 0 ? best.t : null;
}

// GDD §8 Flanker: path to the tile behind the target (opposite its facing).
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
const BACK = { N: [0, 1], S: [0, -1], E: [-1, 0], W: [1, 0] };

function flanker(state, enemy, grid, target) {
  const [bx, by] = BACK[target.facing || 'S'] || [0, 1];
  const back = { x: target.x + bx, y: target.y + by };
  const path = reachable(grid, { ...enemy, pos: { x: enemy.x, y: enemy.y }, team: 'ally' }, back, envFor(state, enemy, grid));
  if (path && path.length > 1) return path[path.length - 1];
  return stepToward(state, enemy, grid, back.x, back.y);
}

// GDD §2: a move step that respects the leash point when set (Cinder Knight boss, Warden gate).
function leashed(state, enemy, grid, tx, ty) {
  const leash = enemy.boss ? enemy.boss : enemy.gate ? { x: enemy.gate.x, y: enemy.gate.y } : null;
  const maxDist = enemy.boss ? 3 : enemy.gate ? 2 : Infinity;
  if (!leash) return stepToward(state, enemy, grid, tx, ty);
  const to = stepToward(state, enemy, grid, tx, ty);
  if (to && dist(to, leash) <= maxDist) return to;
  const hold = stepToward(state, enemy, grid, leash.x, leash.y);
  return hold && dist(hold, enemy) > 0 ? hold : null;
}

// GDD §8 ability choice over the unit's ability list. Returns { kind:'ability', ... } or null.
function tryAbilities(state, enemy, target, allies) {
  const grid = gridFor(state);
  for (const ab of enemy.abilities || []) {
    if (!canAct(state, enemy, target, ab)) continue;
    const side = ab.target === 'ally' ? 'enemy' : 'player';
    const pool = side === 'enemy' ? allies.filter((u) => u !== enemy && alive(u)) : state.units.filter((u) => u.side === 'player' && alive(u));
    const band = pool.filter((u) => inBand(dist(enemy, u), ab, enemy));
    if (!band.length) continue;
    // GDD §8 boss phase 1: Emberflare aims at the healer if visible, before the cluster check.
    if (enemy.ai === 'Boss script' && ab.name === 'Emberflare') {
      const healer = band.find((u) => u.job === 'Hearthkeeper');
      if (healer) return { kind: 'ability', ability: ab.name, target: healer };
    }
    // GDD §8 clusters: 2+ units inside the ability radius, else skip to the next ability.
    if (ab.rad != null && ab.rad > 0) {
      const inRad = band.filter((u) => dist(enemy, u) <= ab.rad);
      if (inRad.length < 2) continue;
      const t = inRad.sort((a, b) => dist(enemy, a) - dist(enemy, b) || a.x - b.x || a.y - b.y)[0];
      return { kind: 'ability', ability: ab.name, target: t };
    }
    const sorted = band.sort((a, b) => dist(enemy, a) - dist(enemy, b) || a.x - b.x || a.y - b.y);
    // GDD §8 Cautious healer: Mend only an ally below 70% HP.
    if (ab.name === 'Mend') {
      const hurt = sorted.filter((u) => u.hp / u.maxHp < 0.7).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.x - b.x || a.y - b.y)[0];
      if (hurt) return { kind: 'ability', ability: ab.name, target: hurt };
      continue;
    }
    // GDD §8 Ash Wraith: Chill Touch only on the first action of battle.
    if (ab.name === 'Chill Touch' && state.firstTurn === false) continue;
    return { kind: 'ability', ability: ab.name, target: sorted[0] };
  }
  return null;
}

// GDD §8 Hollow Warden boss script: phase-gated abilities on their turn counts.
function bossScript(state, enemy) {
  const ph = enemy.phase || 1;
  const t = enemy.turnsInPhase || 0;
  if (ph === 3 && t % 2 === 0 && t > 0) {
    const ab = (enemy.abilities || []).find((a) => a.name === 'Emberfall');
    const pool = state.units.filter((u) => u.side === 'player' && alive(u));
    if (ab && canAct(state, enemy, pool[0], ab) && pool.some((u) => dist(enemy, u) <= 5 && u.hp / u.maxHp < 0.6))
      return { kind: 'ability', ability: ab.name, target: pool.filter((u) => dist(enemy, u) <= 5).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] };
  }
  if (ph === 2 && t % 3 === 0 && t > 0) {
    const ab = (enemy.abilities || []).find((a) => a.name === 'Cinder Wall');
    if (ab && canAct(state, enemy, enemy, ab)) return { kind: 'ability', ability: ab.name, target: enemy };
  }
  return null;
}

// GDD §8 one behaviour line per enemy; anything unknown falls through to Aggressive.
export function chooseAction(state, enemy) {
  const grid = gridFor(state);
  const enemies = state.units.filter((u) => u !== enemy && u.side === enemy.side && alive(u));
  const players = state.units.filter((u) => u.side !== enemy.side && alive(u));
  const near = nearest(state, enemy);
  if (!players.length) return { kind: 'wait' }; // edge: nothing to fight

  // GDD §8 Area blocker (Bridge Troll): hold the chokepoint; Ground Slam only with 2+ units in radius 1.
  if (enemy.ai === 'Area blocker' && enemy.holdTile) {
    if (dist(enemy, enemy.holdTile) > 0) {
      const to = leashed(state, enemy, grid, enemy.holdTile.x, enemy.holdTile.y);
      if (to) return { kind: 'move', to };
      return { kind: 'wait' };
    }
    const ab = (enemy.abilities || [])[0];
    if (ab && canAct(state, enemy, near && near.u, ab) && players.filter((u) => dist(enemy, u) <= (ab.rad ?? 1)).length >= 2)
      return { kind: 'ability', ability: ab.name, target: near.u };
    if (near && dist(enemy, near.u) <= 1) return { kind: 'attack', target: near.u };
    return { kind: 'wait' };
  }

  // GDD §8 Guards the leader (Cinder Knight): never leaves its boss within 3 tiles; intercepts at 2.
  if (enemy.ai === 'Guards the leader' && enemy.boss) {
    if (near && dist(enemy, near.u) <= 2 && dist(enemy, near.u) <= (enemy.rng ?? 1)) return { kind: 'attack', target: near.u };
    if (dist(enemy, enemy.boss) <= 3) return { kind: 'wait' }; // already within leash
    return { kind: 'move', to: leashed(state, enemy, grid, enemy.boss.x, enemy.boss.y) || enemy.holdTile || { x: enemy.x, y: enemy.y } };
  }

  // GDD §8 Ranged kiter (Compact Crossbow): stay 3+ tiles out; attack anything inside its 2-5 band.
  if (enemy.ai === 'Ranged kiter' && near) {
    const d = dist(enemy, near.u);
    if (d >= (enemy.rngMin ?? 2) && d <= (enemy.rngMax ?? 5)) return { kind: 'attack', target: near.u };
    const to = stepToward(state, enemy, grid, near.u.x + (near.u.x - enemy.x) * 2 || near.u.x + 1, near.u.y + (near.u.y - enemy.y) * 2);
    const away = stepToward(state, enemy, grid, enemy.x + (enemy.x - near.u.x) * 3, enemy.y + (enemy.y - near.u.y) * 3);
    const pick = away || to;
    if (pick) return { kind: 'move', to: pick };
    return { kind: 'wait' };
  }

  // GDD §8 Cautious healer: heal the lowest-HP ally below 70% within 5, then act offensively.
  if (enemy.ai === 'Cautious healer') {
    const ab = (enemy.abilities || []).find((a) => a.target === 'ally');
    if (ab && canAct(state, enemy, null, ab)) {
      const hurt = enemies.concat(enemy).filter((u) => u !== enemy && alive(u) && u.hp / u.maxHp < 0.7 && dist(enemy, u) <= 5)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) return { kind: 'ability', ability: ab.name, target: hurt };
    }
    const act = tryAbilities(state, enemy, near && near.u, enemies);
    if (act) return act;
    if (near && dist(enemy, near.u) <= 1) return { kind: 'attack', target: near.u };
    if (near && near.d <= (enemy.rngMax ?? 5)) {
      const to = stepToward(state, enemy, grid, near.u.x, near.u.y);
      if (to) return { kind: 'move', to };
    }
    return { kind: 'wait' };
  }

  // GDD §8 Flanker (Emberwolf): pathfind behind the target and attack the back.
  if (enemy.ai === 'Flanker' && near) {
    const t = near.u;
    if (dist(enemy, t) <= (enemy.rng ?? 1)) {
      const back = BACK[t.facing || 'S'];
      const fromFront = t.facing === 'S' ? enemy.y > t.y : t.facing === 'N' ? enemy.y < t.y : enemy.x > t.x;
      if (fromFront) {
        const to = flanker(state, enemy, grid, t);
        if (to) return { kind: 'move', to };
      }
      return { kind: 'attack', target: t };
    }
    const to = flanker(state, enemy, grid, t);
    if (to) return { kind: 'move', to };
    return { kind: 'wait' };
  }

  // GDD §8 Boss script (Hollow Warden): phase gates first, then the phase-1 rotation; leash to its gate.
  if (enemy.ai === 'Boss script') {
    const scripted = bossScript(state, enemy);
    if (scripted) return scripted;
    const ab = tryAbilities(state, enemy, near && near.u, enemies);
    if (ab) return ab;
    if (near && dist(enemy, near.u) <= (enemy.rng ?? 1)) return { kind: 'attack', target: near.u };
    if (near) {
      const to = leashed(state, enemy, grid, near.u.x, near.u.y);
      if (to && dist(to, enemy) > 0) return { kind: 'move', to };
    }
    return { kind: 'wait' };
  }

  // GDD §8 Aggressive (default): special ability if usable, else close to the nearest unit and attack.
  const act = tryAbilities(state, enemy, near && near.u, enemies);
  if (act) return act;
  const meleeMax = enemy.rngMax ?? enemy.rng ?? 1; // GDD §8: attack only within real band
  if (near) {
    const d = dist(enemy, near.u);
    if (d <= meleeMax) return { kind: 'attack', target: near.u };
    // Move toward the nearest target; attack if the move step lands in range
    const env = envFor(state, enemy, grid);
    const cells = moveRange(grid, { ...enemy, pos: { x: enemy.x, y: enemy.y }, team: 'ally' }, env);
    let best = null;
    for (const t of cells) {
      const dt = Math.abs(t.x - near.u.x) + Math.abs(t.y - near.u.y);
      if (dt <= meleeMax) { if (!best || dt < best.d) best = { t, d: dt }; }
    }
    if (best) return { kind: 'attack', target: near.u };
    const to = stepToward(state, enemy, grid, near.u.x, near.u.y);
    if (to) return { kind: 'move', to };
  }
  return { kind: 'wait' };
}