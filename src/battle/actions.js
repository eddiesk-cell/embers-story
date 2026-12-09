// m-battle-actions — resolve move/attack/ability/item/wait into state changes (GDD §1,§2,§3,§5,§6,§7).
import { moveRange } from './grid.js';
import { physicalDamage, magicalDamage, critChance, applyDamage } from './formulas.js';
import { applyStatus } from './status.js';
import { endTurn } from './ct.js';

// GDD §2: tile enterable and within move budget (grid Dijkstra decides pathability).
export function canMove(b, unit, tile) {
  if (!b.grid) return false;
  const env = { ...b, units: b.units.map((u) => ({ ...u, pos: { x: u.x, y: u.y } })) };
  return moveRange(b.grid, env.units.find((u) => u.pos.x === unit.x && u.pos.y === unit.y), env).some((t) => t.x === tile.x && t.y === tile.y);
}

// GDD §5: ability usable — MP enough.
export function canAct(b, unit, target, ability) {
  if (ability && (unit.mp ?? 0) < (ability.mp ?? 0)) return false;
  return true;
}

// GDD §6 KO: 0 HP = Down with 3-turn countdown, never removed here.
function checkKO(u) {
  if (u.hp <= 0 && !u.ko) { u.ko = true; u.koCountdown = 3; }
}

// GDD §3: attack — physical, crit roll, facing from action.
function doAttack(b, unit, action) {
  const t = action.target;
  const dmg = physicalDamage({ PA: unit.pa ?? 0, weaponPower: action.weapon?.power ?? 100 }, { pdef: t.paDef ?? 0 });
  const crit = Math.random() * 100 < critChance(unit, t);
  const applied = applyDamage(t, dmg, { crit });
  checkKO(t);
  return { kind: 'attack', from: unit.pos ?? { x: unit.x, y: unit.y }, target: t, damage: applied, crit };
}

// GDD §5 + §1: ability — instant vs pending Cast (charge>0); heal via item/ability power.
function doAbility(b, unit, action) {
  const t = action.target;
  const ability = action.ability || {};
  if (ability.heal != null) {
    const heal = Math.min(ability.heal, t.maxHp - t.hp);
    t.hp += heal;
    if (ability.status) applyStatus(t, ability.status, ability.statusDuration ?? 4);
    return { kind: 'heal', target: t, heal };
  }
  unit.mp = (unit.mp ?? 0) - (ability.mp ?? 0);
  if ((ability.charge ?? 0) > 0) {
    // GDD §1: Cast object gains 10 CT per tick; resolves at Charge; MP not refunded on cancel.
    return { kind: 'cast', pending: true, cast: { ct: 0, charge: ability.charge, caster: unit, ability }, target: t };
  }
  const dmg = magicalDamage(
    { MA: unit.ma ?? 0, power: ability.power ?? 100, element: ability.element },
    { mdef: t.maDef ?? 0, element: t.element, absorb: t.absorb, null: t.null, immune: t.immune, resists: t.resists, weak: t.weak });
  const applied = dmg >= 0 ? applyDamage(t, dmg) : (t.hp = Math.min(t.maxHp, t.hp - dmg), -dmg);
  checkKO(t);
  if (ability.status && dmg > 0) applyStatus(t, ability.status, ability.statusDuration ?? 4);
  return { kind: 'ability', target: t, damage: dmg };
}

// GDD §7 item: flat heal, overflow wasted.
function doItem(b, unit, action) {
  const t = action.target;
  const heal = Math.min(action.item.heal ?? 0, t.maxHp - t.hp);
  t.hp += heal;
  return { kind: 'item', target: t, heal };
}

// Resolve an action; ends with GDD §1 CT adjustment via endTurn.
export function resolve(b, unit, action) {
  const from = { x: unit.x ?? 0, y: unit.y ?? 0 };
  let results = [];
  let moved = false;
  if (action.kind === 'move') {
    unit.x = action.to.x; unit.y = action.to.y; moved = true;
    results.push({ kind: 'move', from, to: { x: unit.x, y: unit.y } });
  } else if (action.kind === 'attack') {
    results.push(doAttack(b, unit, action));
  } else if (action.kind === 'ability') {
    if (!canAct(b, unit, action.target, action.ability)) return results;
    results.push(doAbility(b, unit, action));
  } else if (action.kind === 'item') {
    results.push(doItem(b, unit, action));
  }
  const acted = action.kind !== 'wait';
  endTurn(unit, { moved, acted });
  results.push({ kind: 'endTurn', newCt: unit.ct });
  return results;
}