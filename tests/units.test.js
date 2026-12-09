import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ability, fromMember, fromEnemy } from '../src/battle/units.js';
import { ABILITIES } from '../src/data/abilities.js';
import { ENEMIES } from '../src/data/enemies.js';
import { JOBS } from '../src/data/jobs.js';

const byName = name => ABILITIES.find(a => a.name === name);

// --- ability() tests -------------------------------------------------------

test('ability("Mend") — heal true, stat ma, target ally, rng 1–5, power 110, Holy', () => {
  const a = ability('Mend');
  assert.equal(a.heal, true);
  assert.equal(a.stat, 'ma');
  assert.equal(a.target, 'ally');
  assert.deepEqual({ rngMin: a.rngMin, rngMax: a.rngMax }, { rngMin: 1, rngMax: 5 });
  assert.equal(a.power, 110);
  assert.equal(a.element, 'Holy');
  assert.equal(a.mp, 6);
  assert.equal(a.charge, 0);
});

test('ability("Ward") — power 0, rad 1, status Protect, statusDuration 3, target ally', () => {
  const a = ability('Ward');
  assert.equal(a.power, 0);
  assert.equal(a.rad, 1);
  assert.equal(a.status, 'Protect');
  assert.equal(a.statusDuration, 3);
  assert.equal(a.target, 'ally');
  assert.equal(a.element, 'Holy');
});

test('ability("Cleave") — stat pa, rad 1, no status, target any (area damage)', () => {
  const a = ability('Cleave');
  assert.equal(a.stat, 'pa');
  assert.equal(a.rad, 1);
  assert.equal(a.status, null);
  assert.equal(a.statusDuration, null);
  assert.equal(a.target, 'any');
  assert.equal(a.element, 'Neutral');
});

test('ability("Renewal") — heal true, rad 2, charge 40, status Regen, statusDuration 3', () => {
  const a = ability('Renewal');
  assert.equal(a.heal, true);
  assert.equal(a.rad, 2);
  assert.equal(a.charge, 40);
  assert.equal(a.status, 'Regen');
  assert.equal(a.statusDuration, 3);
  assert.equal(a.target, 'ally');
});

test('ability("Emberflare") as enemy ability — stat ma, rad 1, status Burn, statusDuration 3, target any', () => {
  const a = ability('Emberflare');
  assert.equal(a.stat, 'ma');
  assert.equal(a.rad, 1);
  assert.equal(a.status, 'Burn');
  assert.equal(a.statusDuration, 3);
  assert.equal(a.element, 'Fire');
  assert.equal(a.target, 'any');
});

test('ability("Shield Bash") — stat pa, status Slow, statusDuration 2', () => {
  const a = ability('Shield Bash');
  assert.equal(a.stat, 'pa');
  assert.equal(a.status, 'Slow');
  assert.equal(a.statusDuration, 2);
  assert.equal(a.target, 'enemy');
});

// --- fromEnemy() tests -----------------------------------------------------

test('fromEnemy("ember-sentinel", 10, 0, 0) — scales hp 120→139, pa 70→81, resists Fire, ai Aggressive', () => {
  const u = fromEnemy('ember-sentinel', 10, 0, 0);
  assert.equal(u.hp, 139);
  assert.equal(u.pa, 81);
  assert.deepEqual(u.resists, ['Fire']);
  assert.equal(u.ai, 'Aggressive');
  assert.equal(u.team, 'enemy');
  assert.equal(u.side, 'enemy');
  assert.equal(u.x, 0);
  assert.equal(u.y, 0);
  assert.equal(u.ct, 0);
  assert.deepEqual(u.statuses, []);
});

test('fromEnemy("compact-crossbow", 2, 0, 0).ai === "Ranged kiter"', () => {
  const u = fromEnemy('compact-crossbow', 2, 0, 0);
  assert.equal(u.ai, 'Ranged kiter');
  assert.equal(u.team, 'enemy');
  assert.equal(u.side, 'enemy');
});

test('fromEnemy base stats at listed level match GDD §8', () => {
  const u = fromEnemy('ember-sentinel', 8, 0, 0);
  assert.equal(u.hp, 120);
  assert.equal(u.mp, 40);
  assert.equal(u.pa, 70);
  assert.equal(u.ma, 66);
  assert.equal(u.paDef, 60);
  assert.equal(u.maDef, 56);
  assert.equal(u.speed, 11);
  assert.equal(u.move, 4);
  assert.equal(u.jump, 2);
  assert.deepEqual({ rngMin: u.rngMin, rngMax: u.rngMax }, { rngMin: 1, rngMax: 4 });
});

test('fromEnemy "Weak Ice" enemy sets weak to ["Ice"]', () => {
  const u = fromEnemy('emberwolf', 3, 0, 0);
  assert.deepEqual(u.weak, ['Ice']);
  assert.equal(u.team, 'enemy');
});

// --- fromMember() tests ----------------------------------------------------

test('fromMember with job "ashblade" — job "Ashblade", base PA as pa', () => {
  const u = fromMember({
    id: 'seryn', name: 'Seryn', job: 'ashblade', level: 1, hp: 62, mp: 12,
    abilities: { learned: [] },
  }, 0, 0);
  assert.equal(u.job, 'Ashblade');
  assert.equal(u.pa, JOBS.Ashblade.base.PA);
  assert.equal(u.team, 'player');
  assert.equal(u.side, 'player');
  assert.equal(u.hp, 62);
  assert.equal(u.mp, 12);
  assert.equal(u.x, 0);
  assert.equal(u.y, 0);
  assert.equal(u.ct, 0);
  assert.deepEqual(u.statuses, []);
});

test('fromMember with custom stats overrides job base', () => {
  const u = fromMember({
    id: 'seryn', name: 'Seryn', job: 'ashblade', level: 1, hp: 55, mp: 10,
    abilities: { learned: [] },
    stats: { PA: 80, MA: 30, PAD: 50, MAD: 35, HP: 60, MP: 15, Spd: 18 },
  }, 1, 2);
  assert.equal(u.pa, 80);
  assert.equal(u.ma, 30);
  assert.equal(u.paDef, 50);
  assert.equal(u.maDef, 35);
  assert.equal(u.hp, 55);
  assert.equal(u.maxHp, 60);
  assert.equal(u.mp, 10);
  assert.equal(u.maxMp, 15);
  assert.equal(u.speed, 18);
  assert.equal(u.x, 1);
  assert.equal(u.y, 2);
});

test('fromMember clamps hp when member hp exceeds maxHp', () => {
  const u = fromMember({
    id: 'seryn', name: 'Seryn', job: 'ashblade', level: 1, hp: 70, mp: 12,
    abilities: { learned: [] },
    stats: { PA: 80, MA: 30, PAD: 50, MAD: 35, HP: 60, MP: 15, Spd: 18 },
  }, 0, 0);
  assert.equal(u.hp, 60);
  assert.equal(u.maxHp, 60);
});

test('fromMember maps learned ability ids through ability()', () => {
  const u = fromMember({
    id: 'seryn', name: 'Seryn', job: 'hearthkeeper', level: 1, hp: 46, mp: 40,
    abilities: { learned: ['mend-hearthkeeper', 'ward-hearthkeeper'] },
  }, 0, 0);
  assert.equal(u.abilities.length, 2);
  assert.equal(u.abilities[0].name, 'Mend');
  assert.equal(u.abilities[1].name, 'Ward');
  assert.equal(u.abilities[0].heal, true);
  assert.equal(u.abilities[1].status, 'Protect');
});

test('ability("mend-hearthkeeper") resolves by id — name is "Mend"', () => {
  const a = ability('mend-hearthkeeper');
  assert.equal(a.name, 'Mend');
  assert.equal(a.heal, true);
  assert.equal(a.stat, 'ma');
});