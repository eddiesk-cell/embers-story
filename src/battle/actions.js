// m-battle-actions — resolve move/attack/ability/item/wait into state changes (GDD §1,§2,§3,§5,§6,§7).
import { moveRange } from './grid.js';
import { physicalDamage, magicalDamage, critChance, hitChance, healAmount, applyDamage } from './formulas.js';
import { applyStatus } from './status.js';
import { endTurn } from './ct.js';
import { makeRng } from '../core/rng.js';
import { getState } from '../core/state.js';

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
function checkKO(u, koTurn) {
  if (u.hp <= 0 && !u.ko) { u.ko = true; u.koCountdown = 3; u.koTurn = koTurn; }
}

// GDD §3: facing bonus from target's facing direction relative to attacker position.
// target.facing is N/E/S/W. Attacker is at (ax,ay), target at (tx,ty).
// If target faces the attacker -> FRONT (penalty -10 for attacker); if opposite -> BACK (+20 for attacker); else SIDE (0).
function facingBonus(target, ax, ay) {
  const dx = ax - (target.x ?? 0);
  const dy = ay - (target.y ?? 0);
  // Determine direction from target to attacker; for ranged attackers take dominant axis
  let dirToAttacker;
  if (dx === 0 && dy === 0) dirToAttacker = 'S';
  else if (Math.abs(dx) >= Math.abs(dy)) dirToAttacker = dx > 0 ? 'E' : 'W';
  else dirToAttacker = dy > 0 ? 'S' : 'N';
  const f = target.facing ?? 'S';
  if (f === dirToAttacker) return 'front';   // target faces attacker -> front penalty
  if (opposite(f) === dirToAttacker) return 'back'; // attacker behind target -> back bonus
  return 'side';
}
function opposite(f) {
  return { N: 'S', S: 'N', E: 'W', W: 'E' }[f] ?? f;
}

// GDD §3: hit = Accuracy - Evasion + FacingBonus + HeightBonus, clamped 20-97.
// We use formulas.hitChance which expects att.facing as 'front'/'back'/'side'.
function rollHit(b, att, def, baseAcc) {
  const fb = facingBonus(def, att.x ?? 0, att.y ?? 0);
  const ah = (att.h ?? 0);
  const dh = (def.h ?? 0);
  // Build att with accuracy, facing, h for hitChance
  const attForHit = { accuracy: baseAcc, speed: att.speed ?? 0, facing: fb, h: ah };
  const defForHit = { speed: def.speed ?? 0, h: dh };
  const hc = hitChance(attForHit, defForHit);
  return b.rng.chance(hc / 100);
}

// GDD §3: attack — physical, hit roll, crit roll, facing from action.
function doAttack(b, unit, action) {
  const t = action.target;
  const hit = rollHit(b, unit, t, 90);
  if (!hit) return { kind: 'attack', from: { x: unit.x ?? 0, y: unit.y ?? 0 }, target: t, miss: true };
  const dmg = physicalDamage({ PA: unit.pa ?? 0, weaponPower: action.weapon?.power ?? 100, burn: unit.burn, statuses: unit.statuses }, { pdef: t.paDef ?? 0 });
  const cc = critChance(unit, t);
  const crit = b.rng.chance(cc / 100);
  const applied = applyDamage(t, dmg, { crit });
  checkKO(t, action.turn);
  return { kind: 'attack', from: { x: unit.x ?? 0, y: unit.y ?? 0 }, target: t, damage: dmg, crit };
}

// GDD §6: Cleanse removes all negative statuses and heals 20% max HP.
function doCleanse(b, unit, t) {
  t.statuses = (t.statuses || []).filter((s) => s.id !== 'poison' && s.id !== 'burn' && s.id !== 'slow');
  const heal = Math.floor((t.maxHp ?? 30) * 0.2);
  t.hp = Math.min(t.maxHp ?? t.hp, t.hp + heal);
  return { kind: 'cleanse', target: t, heal, ability: { name: 'Cleanse' } };
}

// GDD §6: Renewal applies Regen status to target and all allies within rad 2,
// heals each on entry. Heal scales with MA (healAmount formula).
function doRenewal(b, unit, t, ability) {
  const rad = ability.rad ?? 2;
  const targets = b.units.filter(u => u.hp > 0 && u.team === unit.team &&
    Math.abs(u.x - t.x) + Math.abs(u.y - t.y) <= rad);
  for (const ally of targets) {
    const heal = Math.min(healAmount(ability.power ?? 100, unit.ma ?? 0, ally.maxHp), ally.maxHp - ally.hp);
    ally.hp = Math.min(ally.maxHp, ally.hp + heal);
    applyStatus(ally, 'regen', ability.statusDuration ?? 3);
  }
  return { kind: 'renewal', target: t, targets, ability };
}

// GDD §6: Last Rite revives a Down ally at 50% HP, clears KO countdown.
function doLastRite(b, unit, t, ability) {
  if (t.hp <= 0 && t.ko) {
    t.hp = Math.floor(t.maxHp / 2);
    t.ko = false;
    t.koCountdown = 0;
    t.koTurn = undefined;
  }
  return { kind: 'last-rite', target: t, ability };
}

// GDD §5 + §1: ability — instant vs pending Cast (charge>0); heal via healAmount; hit roll for damage.
function doAbility(b, unit, action) {
  const t = action.target;
  const ability = action.ability || {};
  const mpCost = ability.mp ?? 0;
  const rad = ability.rad ?? 0;
  const isAlly = ability.target === 'ally';

  if (ability.name === 'Cleanse') {
    unit.mp = (unit.mp ?? 0) - mpCost;
    return doCleanse(b, unit, t);
  }

  if (ability.name === 'Renewal') {
    unit.mp = (unit.mp ?? 0) - mpCost;
    return doRenewal(b, unit, t, ability);
  }

  if (ability.name === 'Last Rite') {
    unit.mp = (unit.mp ?? 0) - mpCost;
    return doLastRite(b, unit, t, ability);
  }

  if (ability.heal != null) {
    unit.mp = (unit.mp ?? 0) - mpCost;
    if (rad > 0 && action.at) {
      const ax = action.at.x, ay = action.at.y;
      const targets = b.units.filter(u => u.hp > 0 && u.team === unit.team &&
        Math.abs(u.x - ax) + Math.abs(u.y - ay) <= rad);
      for (const ally of targets) {
        const heal = Math.min(healAmount(ability.power ?? ability.heal, unit.ma ?? 0, ally.maxHp), ally.maxHp - ally.hp);
        ally.hp += heal;
      }
      if (ability.status) for (const ally of targets) applyStatus(ally, ability.status, ability.statusDuration ?? 4);
      return { kind: 'heal', target: t, at: { x: ax, y: ay }, rad, targets, ability };
    }
    const heal = Math.min(healAmount(ability.power ?? ability.heal, unit.ma ?? 0, t.maxHp), t.maxHp - t.hp);
    t.hp += heal;
    // GDD §6: Mend removes poison from the target
    if (ability.name === 'Mend') {
      t.statuses = (t.statuses || []).filter((s) => s.id !== 'poison');
    }
    if (ability.status) applyStatus(t, ability.status, ability.statusDuration ?? 4);
    return { kind: 'heal', target: t, heal, ability };
  }

  unit.mp = (unit.mp ?? 0) - mpCost;
  if ((ability.charge ?? 0) > 0) {
    return { kind: 'cast', pending: true, cast: { ct: 0, charge: ability.charge, caster: unit, ability, at: action.at }, target: t };
  }

  // GDD §5 area: rad > 0 and action.at -> hit every living unit within Manhattan rad of at
  if (rad > 0 && action.at) {
    const ax = action.at.x, ay = action.at.y;
    const targetFilter = ability.target === 'ally' ? u => u.team === unit.team :
                         ability.target === 'enemy' ? u => u.team !== unit.team :
                         () => true;
    const hits = b.units.filter(u => u !== unit && u.hp > 0 && targetFilter(u) &&
      Math.abs(u.x - ax) + Math.abs(u.y - ay) <= rad);
    for (const target of hits) {
      if (!isAlly) {
        const hit = rollHit(b, unit, target, 85);
        if (!hit) continue;
      }
      const dmg = ability.stat === 'pa'
        ? physicalDamage({ PA: unit.pa ?? 0, weaponPower: ability.power ?? 100 }, { pdef: target.paDef ?? 0 })
        : magicalDamage({ MA: unit.ma ?? 0, power: ability.power ?? 100, element: ability.element },
            { mdef: target.maDef ?? 0, element: target.element, absorb: target.absorb, null: target.null, immune: target.immune, resists: target.resists, weak: target.weak });
      applyDamage(target, dmg);
      checkKO(target, action.turn);
      if (ability.status && (isAlly || dmg > 0)) applyStatus(target, ability.status, ability.statusDuration ?? 4);
    }
    return { kind: 'ability', target: t, at: { x: ax, y: ay }, rad, hits, ability };
  }

  // Hit roll for damaging ability (single target)
  if (!isAlly) {
    const hit = rollHit(b, unit, t, 85);
    if (!hit) return { kind: 'ability', target: t, miss: true, ability };
  }

  const dmg = ability.stat === 'pa'
    ? physicalDamage({ PA: unit.pa ?? 0, weaponPower: ability.power ?? 100 }, { pdef: t.paDef ?? 0 })
    : magicalDamage({ MA: unit.ma ?? 0, power: ability.power ?? 100, element: ability.element },
        { mdef: t.maDef ?? 0, element: t.element, absorb: t.absorb, null: t.null, immune: t.immune, resists: t.resists, weak: t.weak });
  const applied = dmg >= 0 ? applyDamage(t, dmg) : (t.hp = Math.min(t.maxHp, t.hp - dmg), -dmg);
  checkKO(t, action.turn);
  if (ability.status && (isAlly || dmg > 0)) applyStatus(t, ability.status, ability.statusDuration ?? 4);
  return { kind: 'ability', target: t, damage: dmg, ability };
}

// GDD §7 item: effect by kind of item, target an ally within range.
function doItem(b, unit, action) {
  const t = action.target;
  const item = action.item || {};
  let heal = 0;
  if (item.heal) { heal = Math.min(item.heal, t.maxHp - t.hp); t.hp += heal; }
  if (item.mp) t.mp = (t.mp ?? 0) + item.mp;
  if (item.removes) {
    const bad = item.removes === 'all-bad' ? ['poison', 'burn', 'slow'] : [item.removes];
    t.statuses = (t.statuses || []).filter((s) => !bad.includes(s.id));
  }
  if (item.status) applyStatus(t, item.status, 4);
  if (item.reviveHpPct && t.hp <= 0 && t.ko) {
    t.hp = Math.max(1, Math.floor(t.maxHp * item.reviveHpPct / 100));
    t.ko = false; t.koCountdown = 0; t.koTurn = undefined;
  }
  const inv = getState().inventory;
  if (inv?.items?.[item.id]) { inv.items[item.id]--; if (!inv.items[item.id]) delete inv.items[item.id]; }
  return { kind: 'item', target: t, item: item.id, heal };
}

// Resolve an action; GDD §1: one turn, one CT cost. Track unit.turn across calls.
// endTurn only on {kind:'wait'}. Wait-only gives 40; move+act gives 0.
export function resolve(b, unit, action) {
  if (!b.rng) b.rng = makeRng(b.seed ?? 1);
  if (!unit.turn) unit.turn = { moved: false, acted: false };
  const from = { x: unit.x ?? 0, y: unit.y ?? 0 };
  let results = [];
  let moved = false;
  if (action.kind === 'move') {
    unit.x = action.to.x; unit.y = action.to.y; moved = true;
    unit.turn.moved = true;
    results.push({ kind: 'move', from, to: { x: unit.x, y: unit.y } });
  } else if (action.kind === 'attack') {
    unit.turn.acted = true;
    results.push(doAttack(b, unit, action));
  } else if (action.kind === 'ability') {
    if (!canAct(b, unit, action.target, action.ability)) return results;
    unit.turn.acted = true;
    results.push(doAbility(b, unit, action));
  } else if (action.kind === 'item') {
    unit.turn.acted = true;
    results.push(doItem(b, unit, action));
  }

  if (action.kind === 'wait') {
    endTurn(unit, { moved: unit.turn.moved, acted: unit.turn.acted });
    results.push({ kind: 'endTurn', newCt: unit.ct });
    unit.turn = { moved: false, acted: false };
  } else {
    results.push({ kind: 'endTurn', newCt: unit.ct });
  }
  return results;
}