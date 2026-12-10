// m-core-progression: GDD §9 — EXP/level curve, per-job JP, learning, free job switch.
import { JOBS } from '../data/jobs.js';
import { ABILITIES } from '../data/abilities.js';

const THRESHOLDS = [40, 140, 330, 650, 1150, 1890, 2940, 4390, 6390];
const STAT_KEYS = ['PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];

export function gainExp(unit, exp) {
  unit.exp += exp;
  const levels = [];
  while (unit.level < 10 && unit.exp >= THRESHOLDS[unit.level - 1]) {
    const old = unit.maxStats;
    unit.level++;
    STAT_KEYS.forEach((k, i) => {
      const delta = JOBS[unit.job].growths[i];
      unit.maxStats[k] += delta;
      unit.stats[k] += delta;
    });
    levels.push({ level: unit.level });
  }
  return levels;
}

export function gainJp(unit, jp) {
  unit.jp[unit.job] = (unit.jp[unit.job] ?? 0) + jp;
}

export function learn(unit, abilityId) {
  const a = ABILITIES.find((x) => x.id === abilityId || x.name === abilityId);
  if (!a) return false;
  if (unit.learned.includes(abilityId) || unit.learned.includes(a.name)) return false;
  const pool = unit.jp[unit.job] ?? 0;
  if (pool < a.jp) return false;
  unit.jp[unit.job] = pool - a.jp;
  unit.learned.push(a.name);
  return true;
}

export function switchJob(unit, jobId) {
  const job = JOBS[String(jobId).charAt(0).toUpperCase() + String(jobId).slice(1)]
    ?? JOBS[jobId];
  if (!job) return false;
  const g = unit.level - 1;
  STAT_KEYS.forEach((k, i) => {
    unit.maxStats[k] = job.base[k] + job.growths[i] * g;
    unit.stats[k] += unit.maxStats[k] - unit.stats[k]; // keep current-vs-max delta (GDD §9)
    unit.stats[k] = Math.max(0, unit.stats[k]);
  });
  unit.job = jobId;
  unit.ct = 0;
  return true;
}