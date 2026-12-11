// m-battle-ct — CT turn order + charge-time abilities (GDD §1).

// GDD §1 tie-break: higher Speed -> lower y -> lower x -> player before enemy.
const cmp = (a, b) => {
  const sa = a.speed ?? 0, sb = b.speed ?? 0;
  if (sb !== sa) return sb - sa;
  const ya = a.y ?? 0, yb = b.y ?? 0;
  if (ya !== yb) return ya - yb;
  const xa = a.x ?? 0, xb = b.x ?? 0;
  if (xa !== xb) return xa - xb;
  return (a.side === 'player' ? 0 : 1) - (b.side === 'player' ? 0 : 1);
};

// One growth step: living units gain Speed CT (statuses modify that gain);
// pending Cast objects gain 10 CT and resolve at Charge.
// Supports both `statuses` array (engine) and `status` string (tests).
function hasStatus(u, id) {
  if (u.status === id) return true;
  return (u.statuses || []).some((s) => s.id === id);
}

function growUnits(units) {
  for (const u of units) {
    if (u.charge !== undefined || u.hp <= 0) continue;
    if (hasStatus(u, 'sleep')) continue;
    if (hasStatus(u, 'regress')) { u.ct = Math.floor((u.ct ?? 0) * 0.5); if (u.statuses) u.statuses = u.statuses.filter((s) => s.id !== 'regress'); continue; }
    if (hasStatus(u, 'stop')) { u.ct = 0; if (u.statuses) u.statuses = u.statuses.filter((s) => s.id !== 'stop'); continue; }
    const ids = (u.statuses || []).map((s) => s.id);
    let spd = u.speed ?? 0;
    if (ids.includes('poison')) spd = Math.max(0, spd - 5);
    let gain = spd;
    if (ids.includes('slow')) gain = Math.floor(gain * 0.5);
    else if (ids.includes('haste')) gain = Math.floor(gain * 1.5);
    u.ct = (u.ct ?? 0) + gain;
  }
  for (const c of units) {
    if (c.charge === undefined || c.cancelled || c.resolved || c.ct === undefined) continue;
    if (c.charge === 0) { c.resolved = true; continue; }
    if (c.caster && (c.caster.hp <= 0 || c.caster.moved)) { c.cancelled = true; continue; }
    c.ct += 10;
    if (c.ct >= c.charge) c.resolved = true;
  }
}

const readyUnits = (units) =>
  units.filter((u) => u.charge === undefined && u.hp > 0 && (u.ct ?? 0) >= 100).sort(cmp);

// GDD §1: tick = exactly one tick — every living unit gains Speed once,
// ready units keep their CT untouched, return ready units unchanged.
export function tick(units) {
  growUnits(units);
  return readyUnits(units).map((u) => ({ unit: u }));
}

// GDD §1: endTurn — CT = CT - 100 + (moved?0:20) + (acted?0:20)
export function endTurn(unit, { moved, acted }) {
  unit.ct = (unit.ct ?? 0) - 100 + (moved ? 0 : 20) + (acted ? 0 : 20);
}

// GDD §1: nextTurns assumes every unit moves and acts — cost 0 after each turn.
export function nextTurns(units, n) {
  const sim = units.map((u) => ({ ...u, ref: u }));
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 10000) {
    growUnits(sim);
    const ready = sim
      .filter((u) => u.charge === undefined && u.hp > 0 && (u.ct ?? 0) >= 100)
      .sort(cmp);
    for (const u of ready) {
      u.ct -= 100;
      if (out.length < n) out.push({ unit: u.ref });
    }
    if (!ready.length && !sim.some((u) => u.charge === undefined && u.hp > 0 && u.speed > 0)) break;
  }
  return out;
}

export function advance(unit, ticks) {
  const u = { ...unit };
  for (let i = 0; i < ticks; i++) growUnits([u]);
  unit.ct = u.ct;
}