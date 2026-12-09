// m-battle-ct — CT turn order + charge-time abilities (GDD §1).

// GDD §1 tie-break: higher Speed -> lower y -> lower x -> player before enemy.
const tieRank = (u) => ({ speed: u.speed ?? 0, y: u.y ?? 0, x: u.x ?? 0, side: u.side });
const cmp = (a, b) => {
  const ra = tieRank(a), rb = tieRank(b);
  return rb.speed - ra.speed || ra.y - rb.y || ra.x - rb.x ||
    (ra.side === 'player' ? 0 : 1) - (rb.side === 'player' ? 0 : 1);
};

// One growth step: living units gain Speed CT (statuses modify that gain);
// pending Cast objects gain 10 CT and resolve at Charge.
function growUnits(units) {
  for (const u of units) {
    if (u.charge !== undefined || u.hp <= 0) continue;
    if (u.status === 'sleep') continue;
    if (u.status === 'regress') { u.ct = Math.floor((u.ct ?? 0) * 0.5); continue; }
    if (u.status === 'stop') { u.ct = 0; continue; }
    u.ct = (u.ct ?? 0) + (u.speed ?? 0);
  }
  for (const c of units) {
    if (c.charge === undefined || c.resolved || c.ct === undefined) continue;
    if (c.charge === 0) { c.resolved = true; continue; }
    if (c.caster && c.caster.hp <= 0) continue; // cancelled if caster KO'd; MP not refunded
    c.ct += 10;
    if (c.ct >= c.charge) c.resolved = true;
  }
}

const readyUnits = (units) =>
  units.filter((u) => u.charge === undefined && u.hp > 0 && (u.ct ?? 0) >= 100).sort(cmp);

// GDD §1: each living unit gains Speed CT per tick; acts at CT >= 100.
// opts.moved / opts.acted control the +20 turn-cost bonuses.
// If opts.moved is set, opts.acted defaults to true (moved implies acted).
// If opts.moved is not set, opts.acted defaults to false (plain Wait).
export function tick(units, opts = {}) {
  const moved = opts.moved ?? false;
  const acted = opts.acted ?? (opts.moved !== undefined);
  const bonus = (moved ? 0 : 20) + (acted ? 0 : 20);
  // Grow cast objects once per call (even when a unit is ready to act).
  for (const c of units) {
    if (c.charge === undefined || c.resolved || c.ct === undefined) continue;
    if (c.charge === 0) { c.resolved = true; continue; }
    if (c.caster && c.caster.hp <= 0) continue;
    c.ct += 10;
    if (c.ct >= c.charge) c.resolved = true;
  }
  const ready = readyUnits(units);
  if (ready.length) {
    const u = ready[0];
    u.ct = u.ct - 100 + bonus;
    return [{ unit: u }];
  }
  // Apply status effects once, then grow speed until ready.
  for (const u of units) {
    if (u.charge !== undefined || u.hp <= 0) continue;
    if (u.status === 'regress') { u.ct = Math.floor((u.ct ?? 0) * 0.5); continue; }
    if (u.status === 'stop') { u.ct = 0; }
  }
  let guard = 0;
  while (guard++ < 1000) {
    for (const u of units) {
      if (u.charge !== undefined || u.hp <= 0) continue;
      if (u.status === 'sleep') continue;
      if (u.status === 'regress' || u.status === 'stop') continue;
      u.ct = (u.ct ?? 0) + (u.speed ?? 0);
    }
    const grown = readyUnits(units);
    if (grown.length) {
      return [{ unit: grown[0] }];
    }
    if (!units.some((u) => u.charge === undefined && u.hp > 0 && u.speed > 0)) break;
  }
  return [];
}

export function nextTurns(units, n) {
  const sim = units.map((u) => ({ ...u }));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 10000) {
    growUnits(sim);
    const ready = sim
      .filter((u) => u.charge === undefined && u.hp > 0 && (u.ct ?? 0) >= 100)
      .sort(cmp);
    for (const u of ready) {
      u.ct -= 100;
      u.ct += 20; // did not move
      u.ct += 20; // did not act
      if (out.length < n) out.push({ unit: u });
    }
    // shortcut: bail if nothing can ever grow (all speed 0) — avoids infinite loop.
    if (!ready.length && !sim.some((u) => u.charge === undefined && u.hp > 0 && u.speed > 0)) break;
  }
  return out;
}

export function advance(unit, ticks) {
  const u = { ...unit };
  for (let i = 0; i < ticks; i++) growUnits([u]);
  unit.ct = u.ct; // growth only; no act, no bonuses
}