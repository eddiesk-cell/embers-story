// m-battle-formulas — Damage, hit chance, crit, heal math (GDD §3)

// GDD §3 elemental chart. Attacker element -> Target element -> multiplier.
const CHART = {
  Fire:  { Fire: 0.5, Ice: 1.5, Bolt: 1.0, Holy: 0.5, Dark: 1.0, Neutral: 1.0 },
  Ice:   { Fire: 0.5, Ice: 0.5, Bolt: 1.0, Holy: 1.0, Dark: 1.0, Neutral: 1.0 },
  Bolt:  { Fire: 1.5, Ice: 0.5, Bolt: 0.5, Holy: 1.0, Dark: 1.0, Neutral: 1.0 },
  Holy:  { Fire: 1.0, Ice: 1.0, Bolt: 1.0, Holy: 0.25, Dark: 2.0, Neutral: 1.0 },
  Dark:  { Fire: 1.0, Ice: 1.0, Bolt: 1.0, Holy: 2.0, Dark: 0.25, Neutral: 1.0 },
};

// GDD §3 elemental handling: absorb -> negative (heals), null/immune -> 0,
// resists -> 0.5, weak -> 1.5, else chart lookup by attacker+target element.
function elementMul(attEl, def) {
  if (!attEl || attEl === 'Neutral') return 1.0;
  if (def.absorb?.includes(attEl)) return -1.0;
  if (def.null?.includes(attEl) || def.immune?.includes(attEl)) return 0;
  if (def.resists?.includes(attEl)) return 0.5;
  if (def.weak?.includes(attEl)) return 1.5;
  return CHART[attEl]?.[def.element ?? 'Neutral'] ?? 1.0;
}

// GDD §3: dmg = round(PA * weaponPower / 100 * 100 / (def + 100))
// GDD §6: Burn reduces physical damage by 15%.
export function physicalDamage(att, def) {
  let dmg = Math.round(att.PA * (att.weaponPower ?? 100) / 100 * 100 / ((def.pdef ?? 0) + 100));
  const burn = att.burn || (att.statuses || []).some((s) => s.id === 'burn');
  if (burn) dmg = Math.floor(dmg * 0.85);
  return dmg;
}

// GDD §3: dmg = round(MA * abilityPower / 100 * 100 / (mdef + 100)), then elemental multiplier
export function magicalDamage(att, def) {
  const base = Math.round(att.MA * (att.power ?? 100) / 100 * 100 / ((def.mdef ?? 0) + 100));
  const mul = elementMul(att.element, def);
  if (mul < 0) return -Math.round(base * -mul); // absorb: heal for the damage (negative = heal)
  return Math.round(base * mul);
}

// GDD §3: hit = Accuracy - Evasion + FacingBonus + HeightBonus, clamped 20-97
export function hitChance(att, def) {
  const ev = Math.floor((def.speed ?? 0) / 2);
  const facing = att.facing === 'back' ? 20 : att.facing === 'front' ? -10 : 0;
  const dh = (att.h ?? 0) - (def.h ?? 0);
  const height = Math.max(-15, Math.min(15, dh * 5));
  return Math.max(20, Math.min(97, (att.accuracy ?? 90) - ev + facing + height));
}

// GDD §3: crit% = 5 + (attackerSpeed - targetSpeed) / 2, clamped 5-40
export function critChance(att, def) {
  return Math.max(5, Math.min(40, 5 + ((att.speed ?? 0) - (def.speed ?? 0)) / 2));
}

// GDD §3: heal = round(magicPower * (MA + 40) / 100), capped at 60% of max HP
export function healAmount(power, ma, maxHp) {
  return Math.min(Math.round(power * (ma + 40) / 100), Math.floor(maxHp * 0.6));
}

// GDD §6: Protect halves damage taken (physical and magic).
function hasProtect(unit) {
  return (unit.statuses || []).some((s) => s.id === 'protect');
}

// Apply damage to unit, returns applied amount. Crit multiplies by 1.5.
export function applyDamage(unit, dmg, opts = {}) {
  let final = opts.crit ? Math.round(dmg * 1.5) : dmg;
  if (hasProtect(unit)) final = Math.floor(final * 0.5);
  const applied = Math.min(final, unit.hp);
  unit.hp = Math.max(0, unit.hp - applied);
  return applied;
}