// t-progression-test: tests are the SPEC for src/core/progression.js (GDD §9).
// This file must run BEFORE the code exists; tests fail until it is written.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { gainExp, gainJp, learn, switchJob } = await import('../src/core/progression.js');

// Minimal unit stub per GDD §4: Ashblade base stats (Lv1).
const mkUnit = (job = 'Ashblade') => ({
  name: 'Test Unit',
  job,
  level: 1,
  exp: 0,
  jp: {},              // per-job JP pools: unit.jp[jobId]
  learned: [],         // ability ids learned (permanent across job switches)
  stats: { PA: 66, MA: 22, PAD: 55, MAD: 30, HP: 62, MP: 12, Spd: 12 },
  maxStats: { PA: 66, MA: 22, PAD: 55, MAD: 30, HP: 62, MP: 12, Spd: 12 },
  ct: 0,
  statuses: [],
});

const THRESHOLDS = [40, 140, 330, 650, 1150, 1890, 2940, 4390, 6390]; // total EXP to reach Lv2..Lv10 (GDD §9)

test('GDD §9 level curve: 40 EXP reaches level 2 with one LevelUp', () => {
  const u = mkUnit();
  const levels = gainExp(u, 40);
  assert.equal(u.level, 2);
  assert.equal(u.exp, 40);
  assert.deepEqual(levels.map(l => l.level), [2]);
});

test('GDD §9 level curve: 330 EXP crosses three levels (2,3,4) in one call', () => {
  const u = mkUnit();
  const levels = gainExp(u, 330);
  assert.equal(u.level, 4);
  assert.equal(u.exp, 330);
  assert.deepEqual(levels.map(l => l.level), [2, 3, 4]);
});

test('GDD §9 max level: 20000 EXP caps at level 10, EXP is kept', () => {
  const u = mkUnit();
  const levels = gainExp(u, 20000);
  assert.equal(u.level, 10);
  assert.equal(u.exp, 20000);
  assert.deepEqual(levels.map(l => l.level), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('GDD §9 exact-threshold tie: 39 EXP levels nothing, 40 levels exactly one', () => {
  const u = mkUnit();
  assert.deepEqual(gainExp(u, 39), []);
  assert.equal(u.level, 1);
  assert.deepEqual(gainExp(u, 1), [{ level: 2 }]);
  assert.equal(u.level, 2);
});

test('GDD §9 stat recomputation: level 3 Ashblade = base + 2×growth', () => {
  const u = mkUnit();
  gainExp(u, THRESHOLDS[1]); // 140 total -> level 3, +2 growth applications
  // Ashblade growth: PA+4 MA+1 PAD+4 MAD+2 HP+9 MP+2 Spd+1
  assert.equal(u.stats.PA, 66 + 2 * 4);
  assert.equal(u.stats.MA, 22 + 2 * 1);
  assert.equal(u.stats.HP, 62 + 2 * 9);
  assert.equal(u.maxStats.HP, 62 + 2 * 9);
  // current HP/MP rise by the same amount (GDD §9)
  assert.equal(u.stats.HP, u.maxStats.HP);
});

test('GDD §9 zero EXP: no levels gained, unit untouched', () => {
  const u = mkUnit();
  assert.deepEqual(gainExp(u, 0), []);
  assert.equal(u.level, 1);
  assert.equal(u.exp, 0);
});

test('GDD §9 JP: gainJp credits the current job pool only', () => {
  const u = mkUnit('Ashblade');
  gainJp(u, 30);
  assert.equal(u.jp['Ashblade'], 30);
  assert.equal(u.jp['Silkcut'] ?? 0, 0);
});

test('GDD §9 learn: costs listed JP, succeeds, deducts', () => {
  const u = mkUnit('Hearthkeeper');
  u.jp['Hearthkeeper'] = 400;
  assert.equal(learn(u, 'Last Rite'), true); // Last Rite JP 400 (GDD §5)
  assert.ok(u.learned.includes('Last Rite'));
  assert.equal(u.jp['Hearthkeeper'], 0);
});

test('GDD §9 learn: insufficient JP returns false, nothing learned', () => {
  const u = mkUnit('Hearthkeeper');
  u.jp['Hearthkeeper'] = 100;
  assert.equal(learn(u, 'Last Rite'), false); // costs 400
  assert.ok(!u.learned.includes('Last Rite'));
  assert.equal(u.jp['Hearthkeeper'], 100); // JP not spent
});

test('GDD §9 learn: wrong-job JP does not pay for it', () => {
  const u = mkUnit('Ashblade');
  u.jp['Silkcut'] = 500; // plenty of Silkcut JP
  assert.equal(learn(u, 'Last Rite'), false); // Hearthkeeper ability, 400
  assert.ok(!u.learned.includes('Last Rite'));
});

test('GDD §9 learn: re-learning returns false and does not double-charge', () => {
  const u = mkUnit('Hearthkeeper');
  u.jp['Hearthkeeper'] = 400;
  assert.equal(learn(u, 'Last Rite'), true);
  u.jp['Hearthkeeper'] = 400;
  assert.equal(learn(u, 'Last Rite'), false); // already learned
  assert.equal(u.jp['Hearthkeeper'], 400); // refund untouched
});

test('GDD §9 job switch: free, resets CT, keeps level/EXP/learned, uses new job stats', () => {
  const u = mkUnit('Ashblade');
  u.ct = 30;
  gainExp(u, THRESHOLDS[1]); // level 3
  u.learned = ['Last Rite'];
  assert.equal(switchJob(u, 'Silkcut'), true);
  assert.equal(u.job, 'Silkcut');
  assert.equal(u.ct, 0);
  assert.equal(u.level, 3);
  assert.equal(u.exp, 140);
  assert.ok(u.learned.includes('Last Rite')); // learned abilities persist (GDD §9)
  // stats recomputed from Silkcut base + 2×growth: PA 66+2*4=74, Spd 20+2*3=26
  assert.equal(u.stats.PA, 66 + 2 * 4);
  assert.equal(u.stats.Spd, 20 + 2 * 3);
});

test('GDD §9 job switch: unknown job returns false and leaves the unit alone', () => {
  const u = mkUnit('Silkcut');
  u.ct = 12;
  assert.equal(switchJob(u, 'Wizard'), false);
  assert.equal(u.job, 'Silkcut');
  assert.equal(u.ct, 12);
});