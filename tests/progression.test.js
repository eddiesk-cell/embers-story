// t-progression-test: tests are the SPEC for src/core/progression.js (GDD §9).
// Uses the real unit shape from newState().party[0] (Seryn, ashblade, Lv1).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { gainExp, gainJp, learn, switchJob } = await import('../src/core/progression.js');
const { newState } = await import('../src/core/state.js');

const mkUnit = () => newState().party[0]; // Seryn: job 'ashblade', Lv1, hp 62, mp 12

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

test('GDD §9 stat recomputation: level 3 Ashblade = base + 2×growth (hp/mp only, real shape)', () => {
  const u = mkUnit();
  gainExp(u, THRESHOLDS[1]); // 140 total -> level 3, +2 growth applications
  // Ashblade growth: HP+9, MP+2 per level. hp and mp rise by the same amount (GDD §9).
  assert.equal(u.hp, 62 + 2 * 9);   // 80
  assert.equal(u.mp, 12 + 2 * 2);   // 16
});

test('GDD §9 zero EXP: no levels gained, unit untouched', () => {
  const u = mkUnit();
  assert.deepEqual(gainExp(u, 0), []);
  assert.equal(u.level, 1);
  assert.equal(u.exp, 0);
});

test('GDD §9 JP: gainJp credits the current job pool only (lowercase key)', () => {
  const u = mkUnit(); // job 'ashblade'
  gainJp(u, 30);
  assert.equal(u.jp['ashblade'], 30);
  assert.equal(u.jp['silkcut'], 0);
});

test('GDD §9 learn: costs listed JP, succeeds, deducts (abilities.learned)', () => {
  const u = mkUnit();
  u.job = 'hearthkeeper';
  u.jp['hearthkeeper'] = 400;
  assert.equal(learn(u, 'last-rite-hearthkeeper'), true); // id from slug('Last Rite Hearthkeeper')
  assert.ok(u.abilities.learned.includes('last-rite-hearthkeeper'));
  assert.equal(u.jp['hearthkeeper'], 0);
});

test('GDD §9 learn: insufficient JP returns false, nothing learned', () => {
  const u = mkUnit();
  u.job = 'hearthkeeper';
  u.jp['hearthkeeper'] = 100;
  assert.equal(learn(u, 'last-rite-hearthkeeper'), false); // costs 400
  assert.ok(!u.abilities.learned.includes('last-rite-hearthkeeper'));
  assert.equal(u.jp['hearthkeeper'], 100); // JP not spent
});

test('GDD §9 learn: wrong-job JP does not pay for it', () => {
  const u = mkUnit(); // job 'ashblade'
  u.jp['silkcut'] = 500; // plenty of Silkcut JP
  assert.equal(learn(u, 'last-rite-hearthkeeper'), false); // Hearthkeeper ability, 400
  assert.ok(!u.abilities.learned.includes('last-rite-hearthkeeper'));
});

test('GDD §9 learn: re-learning returns false and does not double-charge', () => {
  const u = mkUnit();
  u.job = 'hearthkeeper';
  u.jp['hearthkeeper'] = 400;
  assert.equal(learn(u, 'last-rite-hearthkeeper'), true);
  u.jp['hearthkeeper'] = 400;
  assert.equal(learn(u, 'last-rite-hearthkeeper'), false); // already learned
  assert.equal(u.jp['hearthkeeper'], 400); // refund untouched
});

test('GDD §9 job switch: free, resets CT, keeps level/EXP/learned, hp/mp recalculated', () => {
  const u = mkUnit(); // Seryn ashblade Lv1, hp 62, mp 12
  u.ct = 30;
  gainExp(u, THRESHOLDS[1]); // level 3
  u.hp = 50; // take some damage
  u.mp = 8;
  u.abilities.learned = ['last-rite-hearthkeeper'];

  assert.equal(switchJob(u, 'silkcut'), true);
  assert.equal(u.job, 'silkcut');
  assert.equal(u.ct, 0);
  assert.equal(u.level, 3);
  assert.equal(u.exp, 140);
  assert.ok(u.abilities.learned.includes('last-rite-hearthkeeper')); // learned abilities persist

  // Damage is measured from the Lv3 Ashblade max (62 + 2×9 = 80 HP, 12 + 2×2 = 16 MP).
  // hp 50 -> 30 damage; Silkcut Lv3 max HP = 50 + 2×7 = 64; new hp = 64 − 30 = 34.
  // mp 8 -> 8 used; Silkcut Lv3 max MP = 16 + 2×3 = 22; new mp = 22 − 8 = 14.
  const ashbladeLv3MaxHp = 62 + 2 * 9; // 80
  const damageTaken = ashbladeLv3MaxHp - 50; // 30
  const silkcutLv3MaxHp = 50 + 2 * 7; // 64
  assert.equal(u.hp, Math.max(1, silkcutLv3MaxHp - damageTaken)); // 34

  const ashbladeLv3MaxMp = 12 + 2 * 2; // 16
  const mpUsed = ashbladeLv3MaxMp - 8; // 8
  const silkcutLv3MaxMp = 16 + 2 * 3; // 22
  assert.equal(u.mp, Math.max(0, silkcutLv3MaxMp - mpUsed)); // 14
});

test('GDD §9 job switch: unknown job returns false and leaves the unit alone', () => {
  const u = mkUnit();
  u.ct = 12;
  assert.equal(switchJob(u, 'wizard'), false);
  assert.equal(u.job, 'ashblade');
  assert.equal(u.ct, 12);
});