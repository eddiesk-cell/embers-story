// m-battle-status — status effects: durations, ticks, KO/Down (GDD §6).

// GDD §6: re-apply refreshes duration, magnitude does not stack; Slow removes Haste.
export function applyStatus(unit, id, turns) {
  unit.statuses = unit.statuses || [];
  if (id === 'slow') unit.statuses = unit.statuses.filter((s) => s.id !== 'haste');
  const prev = unit.statuses.find((s) => s.id === id);
  if (prev) { prev.turns = turns; return; } // refresh duration, keep magnitude
  unit.statuses.push({ id, turns, baseHp: unit.hp });
  if (id === 'stop') unit.ct = 0; // GDD §6: Stop sets CT to 0
}

// GDD §6 per-turn amounts: poison −10%, burn −8%, regen +6% (floor, min 1).
// GDD §6: Poison also applies -5 speed (handled in ct.js speedMul).
const TICK = { poison: 0.1, burn: 0.08, regen: 0.06 };

export function tickStatuses(unit) {
  const expired = [];
  for (const s of unit.statuses || []) {
    s.turns -= 1;
    if (s.turns <= 0) { expired.push(s.id); continue; } // expiring tick deals no damage
    const pct = TICK[s.id];
    if (pct === undefined) continue;
    const sign = s.id === 'regen' ? 1 : -1;
    if (sign === 1) {
      const amount = Math.max(1, Math.floor((unit.maxHp ?? unit.hp ?? 1) * pct));
      unit.hp = Math.min(unit.maxHp ?? Infinity, unit.hp + amount);
    } else {
      const base = s.baseHp ?? unit.maxHp ?? unit.hp ?? 1;
      const amount = Math.max(1, Math.floor(base * pct));
      unit.hp = Math.max(0, unit.hp - amount);
    }
  }
  unit.statuses = (unit.statuses || []).filter((s) => s.turns > 0);
  return expired;
}

// GDD §6: 0 HP = Down (KO), not dead.
export const isKO = (unit) => unit.hp <= 0;