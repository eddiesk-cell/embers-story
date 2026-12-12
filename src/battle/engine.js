import { get } from '../data/maps/index.js';
import { makeRng } from '../core/rng.js';
import { emit } from '../core/events.js';
import { fromMember, fromEnemy } from './units.js';
import { makeGrid } from './grid.js';
import { tick, endTurn } from './ct.js';
import { canMove, resolve, checkKO } from './actions.js';
import { chooseAction } from './ai.js';
import { tickStatuses } from './status.js';

export function startBattle(mapId, party, opts = {}) {
  const map = get(mapId);
  const grid = makeGrid(map);
  const seed = opts.seed ?? 1;

  const byId = new Map(party.map((m) => [m.id, m]));
  const used = new Set();
  const players = map.partyStart.map((ps) => {
    const m = byId.get(ps.id);
    if (!m) return null;
    used.add(ps.id);
    return fromMember(m, ps.start.x, ps.start.y);
  }).filter(Boolean);
  let spare = 0;
  for (const m of party) {
    if (used.has(m.id) || !map.spareStarts || spare >= map.spareStarts.length) continue;
    players.push(fromMember(m, map.spareStarts[spare].x, map.spareStarts[spare].y));
    spare++;
  }

  const enemies = map.enemies.map((e, i) => {
    const u = fromEnemy(e.id, e.lv, e.start.x, e.start.y);
    return u ? { ...u, id: `${e.id}-${i}` } : null;
  }).filter(Boolean);

  return {
    mapId,
    map,
    grid,
    units: [...players, ...enemies],
    seed,
    rng: makeRng(seed),
    phase: 'playing',
    active: null,
    waiting: false,
    casts: [],
    turnCount: 0,
  };
}

export function battleUpdate(b, dt) {
  if (b.phase !== 'playing') return;

  resolveCasts(b);

  for (let guard = 0; guard < 2000; guard++) {
    if (b.waiting) return;

    const ready = tick(b.units);
    if (!ready.length) continue;

    const u = ready[0].unit;
    b.active = u;
    b.turnCount++;
    emit('turn:unit', { unitId: u.id });

    // GDD §6: Down countdown — owner's team turns decrement it, but the turn it falls does not count.
    if (u.team === 'player') {
      for (const unit of b.units) {
        if (unit.ko && unit.koCountdown > 0 && unit.team === 'player') {
          if (b.turnCount === unit.koTurn) continue;
          unit.koCountdown--;
          if (unit.koCountdown <= 0) {
            unit.gone = true;
            emit('unit:gone', { unitId: unit.id });
          }
        }
      }
    }

    if (u.team === 'player') {
      u.turn = { moved: false, acted: false };
      tickStatuses(u);
      statusKO(b, u);
      if (u.ko) continue; // fell on its own turn — the engine moves on
      b.waiting = true;
      checkCountdown(b);
      return;
    }

    runEnemyTurn(b, u);
    return;
  }
}

function statusKO(b, u) {
  if (u.hp <= 0 && !u.ko) { checkKO(u, b.turnCount); emit('unit:ko', { unitId: u.id }); }
}

function runEnemyTurn(b, enemy) {
  enemy.turn = { moved: false, acted: false };
  tickStatuses(enemy);
  statusKO(b, enemy);
  if (enemy.ko) { checkVictory(b); return; } // fell on its own turn — it loses it
  for (let i = 0; i < 2; i++) {
    const action = chooseAction(b, enemy);
    if (!action) break;

    if (action.kind === 'move' && !enemy.turn.moved && canMove(b, enemy, action.to)) {
      const from = { x: enemy.x, y: enemy.y };
      enemy.x = action.to.x;
      enemy.y = action.to.y;
      enemy.turn.moved = true;
      enemy.facing = faceToward(enemy, action.to);
      emit('unit:moved', { unitId: enemy.id, from, to: { x: enemy.x, y: enemy.y } });
      continue;
    }

    if (action.kind === 'attack' || action.kind === 'ability') {
      if (enemy.turn.acted) break;
      const ab = action.kind === 'ability' ? findAbility(enemy, action.ability) : null;
      if (ab && (enemy.mp ?? 0) < (ab.mp ?? 0)) break;
      if (ab) enemy.mp = (enemy.mp ?? 0) - (ab.mp ?? 0);
      const results = resolve(b, enemy, {
        kind: action.kind,
        target: action.target,
        ability: ab,
        at: action.at,
        turn: b.turnCount,
        paid: !!ab,
      });
      enemy.turn.acted = true;
      processResults(b, enemy, results);
      continue;
    }

    if (action.kind === 'wait') {
      if (!enemy.turn.acted) {
        enemy.turn.acted = true;
        resolve(b, enemy, { kind: 'wait' });
      }
      break;
    }
  }

  if (!enemy.turn.acted) {
    enemy.turn.acted = true;
    resolve(b, enemy, { kind: 'wait' });
  }
  endTurn(enemy, { moved: enemy.turn.moved, acted: enemy.turn.acted });
  checkVictory(b);
}

function findAbility(unit, ref) {
  if (typeof ref === 'string') {
    return (unit.abilities || []).find((a) => a.name === ref) || null;
  }
  return ref;
}

function faceToward(u, to) {
  const dx = to.x - u.x, dy = to.y - u.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'E' : 'W';
  return dy > 0 ? 'S' : 'N';
}

function processResults(b, unit, results) {
  for (const r of results) {
    if (r.kind === 'attack' || r.kind === 'ability') {
      if (r.miss) {
        emit('ability:miss', { unitId: unit.id, targetId: r.target?.id });
      } else if (r.target && r.damage != null) {
        const dmg = r.damage;
        const killed = r.target.hp <= 0;
        emit('unit:damaged', { unitId: r.target.id, amount: Math.abs(dmg), source: unit.id, killed });
        if (killed) emit('unit:ko', { unitId: r.target.id });
        if (r.kind === 'ability' && r.ability) emit('ability:cast', { unitId: unit.id, abilityId: r.ability.id, targetId: r.target.id });
      }
      } else if (r.kind === 'heal' && r.target) {
        const amount = r.heal ?? 0;
        if (amount > 0) emit('unit:healed', { unitId: r.target.id, amount, source: unit.id });
        if (r.ability) emit('ability:cast', { unitId: unit.id, abilityId: r.ability.id, targetId: r.target.id });
      } else if (r.kind === 'cast' && r.pending) {
      b.casts.push(r.cast);
    }
  }
}

function resolveCasts(b) {
  for (const c of b.casts) {
    if (c.resolved || c.cancelled || c.done) continue;
    if (c.charge === 0) { c.resolved = true; continue; }
    if (!c.caster || c.caster.hp <= 0) { c.cancelled = true; continue; }
    if (c.caster.turn?.moved) { c.cancelled = true; continue; }
    c.ct += 10;
    if (c.ct >= c.charge) c.resolved = true;
  }

  for (const c of b.casts) {
    if (!c.resolved || c.done) continue;
    c.done = true;

    const ab = c.ability || {};
    const t = c.target || c.caster;
    const rad = ab.rad ?? 0;
    const origCharge = ab.charge;
    ab.charge = 0;

    if (ab.heal != null) {
      if (t && t.hp > 0) {
      const results = resolve(b, c.caster, { kind: 'ability', ability: ab, target: t, turn: b.turnCount, paid: true });
        processResults(b, c.caster, results);
      }
    } else if (rad > 0 && c.at) {
      const hits = b.units.filter((u) =>
        u !== c.caster && u.hp > 0 &&
        Math.abs(u.x - c.at.x) + Math.abs(u.y - c.at.y) <= rad
      );
      for (const target of hits) {
        const results = resolve(b, c.caster, { kind: 'ability', ability: ab, target, at: c.at, turn: b.turnCount, paid: true });
        processResults(b, c.caster, results);
      }
    } else if (t && t.hp > 0) {
      const results = resolve(b, c.caster, { kind: 'ability', ability: ab, target: t, turn: b.turnCount, paid: true });
      processResults(b, c.caster, results);
    }

    ab.charge = origCharge;
    emit('ability:cast', { unitId: c.caster.id, abilityId: ab.id });
  }

  b.casts = b.casts.filter((c) => !c.done && !c.cancelled);
  checkVictory(b);
}

export function command(b, action) {
  if (b.phase !== 'playing') return { ok: false, reason: 'not playing' };
  if (!b.waiting || !b.active) return { ok: false, reason: 'not waiting for command' };

  const unit = b.active;
  if (!unit.turn) unit.turn = { moved: false, acted: false };

  const kind = action.kind;

  if (kind === 'move') {
    if (unit.turn.moved) return { ok: false, reason: 'already moved' };
    if (action.to.x === unit.x && action.to.y === unit.y) return { ok: false, reason: 'already there' };
    if (!canMove(b, unit, action.to)) return { ok: false, reason: 'out of range' };
    const from = { x: unit.x, y: unit.y };
    unit.x = action.to.x;
    unit.y = action.to.y;
    unit.turn.moved = true;
    unit.facing = faceToward(from, action.to);
    emit('unit:moved', { unitId: unit.id, from, to: { x: unit.x, y: unit.y } });
    return { ok: true };
  }

  if (kind === 'wait') {
    if (action.facing) unit.facing = action.facing;
    unit.turn.acted = true;
    const results = resolve(b, unit, { kind: 'wait' });
    processResults(b, unit, results);
    endTurn(unit, { moved: unit.turn.moved, acted: unit.turn.acted });
    b.active = null;
    b.waiting = false;
    checkVictory(b);
    return { ok: true };
  }

  if (kind === 'attack') {
    if (unit.turn.acted) return { ok: false, reason: 'already acted' };
    const target = action.target;
    if (!target || target.hp <= 0 || target.team === unit.team) return { ok: false, reason: 'invalid target' };
    const dist = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
    if (dist < 1 || dist > (unit.rngMax ?? 1)) return { ok: false, reason: 'out of range' };
      const results = resolve(b, unit, { kind: 'attack', target, turn: b.turnCount });
    processResults(b, unit, results);
    endTurn(unit, { moved: unit.turn.moved, acted: unit.turn.acted });
    b.active = null;
    b.waiting = false;
    checkVictory(b);
    return { ok: true };
  }

  if (kind === 'ability') {
    if (unit.turn.acted) return { ok: false, reason: 'already acted' };
    const ab = findAbility(unit, action.ability);
    if (!ab) return { ok: false, reason: 'unknown ability' };
    if ((unit.mp ?? 0) < (ab.mp ?? 0)) return { ok: false, reason: 'not enough MP' };

    const target = action.target;
    if (ab.target === 'ally') {
      if (!target || target.team !== unit.team) return { ok: false, reason: 'invalid target' };
      const dist = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
      if (dist < (ab.rngMin ?? 0) || dist > (ab.rngMax ?? 99)) return { ok: false, reason: 'out of range' };
    } else {
      if (!target || target.team === unit.team) return { ok: false, reason: 'invalid target' };
      const dist = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
      if (dist < (ab.rngMin ?? 0) || dist > (ab.rngMax ?? 99)) return { ok: false, reason: 'out of range' };
    }

    // GDD §6: Burn blocks delayed spells (charge > 0) — checked before the spend so the refusal costs nothing.
    if ((ab.charge ?? 0) > 0 && unit.statuses?.some((s) => s.id === 'burn')) {
      return { ok: false, reason: 'burned caster cannot start delayed spell' };
    }

    unit.mp = (unit.mp ?? 0) - (ab.mp ?? 0);
    unit.turn.acted = true;

    if ((ab.charge ?? 0) > 0) {
      b.casts.push({
        ct: 0,
        charge: ab.charge,
        caster: unit,
        ability: ab,
        target,
        at: action.at || { x: target.x, y: target.y },
        resolved: false,
        cancelled: false,
        done: false,
      });
    } else {
      const results = resolve(b, unit, { kind: 'ability', ability: ab, target, at: action.at, turn: b.turnCount, paid: true });
      processResults(b, unit, results);
    }

    endTurn(unit, { moved: unit.turn.moved, acted: unit.turn.acted });
    b.active = null;
    b.waiting = false;
    checkVictory(b);
    return { ok: true };
  }

  if (kind === 'item') {
    if (unit.turn.acted) return { ok: false, reason: 'already acted' };
    const item = action.item;
    if (!item) return { ok: false, reason: 'unknown item' };
    const target = action.target;
    if (!target || target.team !== unit.team) return { ok: false, reason: 'invalid target' };
    const self = target === unit;
    if (target.hp <= 0 && !self && !item.reviveHpPct) return { ok: false, reason: 'invalid target' };
    const dist = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
    if (dist > 0 && (dist < (item.rngMin ?? 1) || dist > (item.rngMax ?? 6))) return { ok: false, reason: 'out of range' };
    const results = resolve(b, unit, { kind: 'item', item, target });
    processResults(b, unit, results);
    endTurn(unit, { moved: unit.turn.moved, acted: unit.turn.acted });
    b.active = null;
    b.waiting = false;
    checkVictory(b);
    return { ok: true };
  }

  return { ok: false, reason: 'unknown action' };
}

function checkVictory(b) {
  if (b.phase !== 'playing') return;
  const enemiesAlive = b.units.some((u) => u.team === 'enemy' && u.hp > 0 && !u.gone);
  const playersAlive = b.units.some((u) => u.team === 'player' && u.hp > 0 && !u.gone);
  if (!enemiesAlive) { b.phase = 'victory'; return; }
  if (!playersAlive) { b.phase = 'defeat'; return; }
}

// GDD §6: check countdown expiry — if Seryn goes gone, defeat.
function checkCountdown(b) {
  if (b.phase !== 'playing') return;
  const seryn = b.units.find((u) => u.id === 'seryn' && u.team === 'player');
  if (seryn && seryn.gone) { b.phase = 'defeat'; return; }
}

export function serialize(b) {
  return {
    mapId: b.mapId,
    phase: b.phase,
    seed: b.seed,
    turnCount: b.turnCount,
    waiting: b.waiting,
    active: b.active ? b.active.id : null,
    units: b.units.map((u) => ({
      id: u.id,
      name: u.name,
      team: u.team,
      x: u.x,
      y: u.y,
      facing: u.facing,
      hp: u.hp,
      maxHp: u.maxHp,
      mp: u.mp,
      maxMp: u.maxMp,
      pa: u.pa,
      ma: u.ma,
      paDef: u.paDef,
      maDef: u.maDef,
      speed: u.speed,
      ct: u.ct ?? 0,
      statuses: (u.statuses || []).map((s) => ({ id: s.id, turns: s.turns })),
      ko: u.ko || false,
      koCountdown: u.koCountdown ?? 0,
    })),
    casts: b.casts.map((c) => ({
      ct: c.ct,
      charge: c.charge,
      casterId: c.caster.id,
      abilityId: c.ability?.id,
      targetId: c.target?.id,
      resolved: c.resolved,
      cancelled: c.cancelled,
    })),
  };
}