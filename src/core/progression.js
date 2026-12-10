// m-core-progression: GDD §9 — EXP/level curve, per-job JP, learning, free job switch.
import { JOBS } from '../data/jobs.js';
import { ABILITIES } from '../data/abilities.js';

const THRESHOLDS = [40, 140, 330, 650, 1150, 1890, 2940, 4390, 6390];

const jobOf = (jobId) => JOBS[String(jobId).charAt(0).toUpperCase() + String(jobId).slice(1)] ?? JOBS[jobId];
export const maxHp = (unit) => jobOf(unit.job).base.HP + jobOf(unit.job).growths[4] * (unit.level - 1);
export const maxMp = (unit) => jobOf(unit.job).base.MP + jobOf(unit.job).growths[5] * (unit.level - 1);

export function gainExp(unit, exp) {
  unit.exp += exp;
  const levels = [];
  const growths = jobOf(unit.job).growths;
  while (unit.level < 10 && unit.exp >= THRESHOLDS[unit.level - 1]) {
    unit.hp += growths[4];
    unit.mp += growths[5];
    unit.level++;
    levels.push({ level: unit.level });
  }
  return levels;
}

export function gainJp(unit, jp) {
  const key = unit.job.toLowerCase();
  unit.jp[key] = (unit.jp[key] ?? 0) + jp;
}

export function learn(unit, abilityId) {
  const a = ABILITIES.find((x) => x.id === abilityId || x.name === abilityId);
  if (!a || unit.abilities.learned.includes(a.id)) return false;
  const key = unit.job.toLowerCase();
  const pool = unit.jp[key] ?? 0;
  if (pool < a.jp) return false;
  unit.jp[key] = pool - a.jp;
  unit.abilities.learned.push(a.id);
  return true;
}

export function switchJob(unit, jobId) {
  const job = jobOf(jobId);
  if (!job) return false;
  const hurt = maxHp(unit) - unit.hp; // damage taken before the switch
  const used = maxMp(unit) - unit.mp;
  unit.job = jobId;
  unit.hp = Math.max(1, maxHp(unit) - hurt);
  unit.mp = Math.max(0, maxMp(unit) - used);
  unit.ct = 0;
  return true;
}