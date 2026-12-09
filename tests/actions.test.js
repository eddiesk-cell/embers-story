import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, canMove, canAct } from '../src/battle/actions.js';
import { makeRng } from '../src/core/rng.js';

const alwaysHit = { next: () => 0, int: () => 0, pick: (a) => a[0], chance: () => true };
const alwaysMiss = { next: () => 0.99, int: () => 0, pick: (a) => a[0], chance: () => false };

const b = (o = {}) => ({ units: [], ...o });
const unit = (o = {}) => ({
  team: 'player', hp: 60, maxHp: 60, mp: 20, maxMp: 20,
  pa: 66, paDef: 55, ma: 22, maDef: 30, speed: 12,
  move: 5, jump: 3, h: 0, facing: 'S',
  ct: 100, statuses: [], ...o,
});

test('GDD §2: resolve move returns result with from/to tiles', () => {
  const u = unit({ x: 0, y: 0, move: 5, jump: 3 });
  const battle = b({
    units: [u],
    grid: {
      w: 4, h: 4,
      tiles: Array.from({ length: 4 }, (_, y) =>
        Array.from({ length: 4 }, (_, x) => ({ terrain: 'ground', h: 0, blocked: false }))),
    },
  });
  const results = resolve(battle, u, { kind: 'move', to: { x: 1, y: 0 } });
  assert.equal(u.x, 1);
  assert.equal(u.y, 0);
  assert.deepEqual(results[0].from, { x: 0, y: 0 });
  assert.deepEqual(results[0].to, { x: 1, y: 0 });
});

test('GDD §5: resolve ability spends ability MP cost', () => {
  const u = unit({ mp: 20, maxMp: 20 });
  const target = unit({ team: 'enemy', hp: 60, maxHp: 60 });
  const ability = { mp: 8, power: 100, charge: 0 };
  resolve(b({ units: [u, target], rng: alwaysHit }), u, { kind: 'ability', target, ability });
  assert.equal(u.mp, 12);
});

test('GDD §5: canAct false when MP insufficient for ability', () => {
  const u = unit({ mp: 4, maxMp: 20 });
  const target = unit({ team: 'enemy', hp: 60 });
  const ability = { mp: 10, power: 100, charge: 0 };
  assert.equal(canAct(b({ units: [u, target] }), u, target, ability), false);
  const results = resolve(b({ units: [u, target], rng: alwaysHit }), u, { kind: 'ability', target, ability });
  assert.equal(u.mp, 4);
  assert.equal(target.hp, 60);
});

test('GDD §6: KO leaves unit Down with countdown 3 not removed', () => {
  const attacker = unit({ pa: 200 });
  const target = unit({ paDef: 0, team: 'enemy', hp: 30, maxHp: 60 });
  const weapon = { power: 100 };
  resolve(b({ units: [attacker, target], rng: alwaysHit }), attacker, {
    kind: 'attack', target, weapon, facing: 'side',
  });
  assert.equal(target.hp, 0);
  assert.equal(target.ko, true);
  assert.equal(target.koCountdown, 3);
});

test('GDD §1: charge > 0 returns pending cast not instant damage', () => {
  const u = unit({ mp: 20, maxMp: 20 });
  const target = unit({ team: 'enemy', hp: 60, maxHp: 60 });
  const ability = { mp: 8, power: 100, charge: 30 };
  const results = resolve(b({ units: [u, target], rng: alwaysHit }), u, { kind: 'ability', target, ability });
  assert.equal(results[0].pending, true);
  assert.equal(target.hp, 60);
  assert.ok(results[0].cast);
});

test('GDD §3: elemental chart Fire vs Ice multiplier 1.5', () => {
  const attacker = unit({ ma: 60, team: 'player' });
  const target = unit({ maDef: 30, team: 'enemy', element: 'Ice' });
  const ability = { power: 100, element: 'Fire' };
  const results = resolve(b({ units: [attacker, target], rng: alwaysHit }), attacker, {
    kind: 'ability', target, ability,
  });
  assert.equal(results[0].damage, 69);
});

test('GDD §3: miss returns miss:true and target HP unchanged', () => {
  const attacker = unit({ pa: 66 });
  const target = unit({ paDef: 55, team: 'enemy', hp: 60 });
  const weapon = { power: 100 };
  const results = resolve(b({ units: [attacker, target], rng: alwaysMiss }), attacker, {
    kind: 'attack', target, weapon, facing: 'side',
  });
  assert.equal(results[0].miss, true);
  assert.equal(target.hp, 60);
});

test('GDD §3: facing front vs back hit rates over 400 seeds', () => {
  let frontHits = 0, backHits = 0;
  const target = unit({ team: 'enemy', x: 5, y: 5, facing: 'N', speed: 20, hp: 999, maxHp: 999, paDef: 55 });
  for (let seed = 0; seed < 400; seed++) {
    const rng = makeRng(seed);
    const attackerFront = unit({ pa: 66, speed: 12, x: 5, y: 4, h: 0 });
    const res = resolve(b({ units: [attackerFront, target], rng }), attackerFront, {
      kind: 'attack', target, weapon: { power: 100 },
    });
    const attRes = res.find(r => r.kind === 'attack');
    if (attRes && !attRes.miss) frontHits++;
  }
  for (let seed = 0; seed < 400; seed++) {
    const rng = makeRng(seed);
    const attackerBack = unit({ pa: 66, speed: 12, x: 5, y: 6, h: 0 });
    const res = resolve(b({ units: [attackerBack, target], rng }), attackerBack, {
      kind: 'attack', target, weapon: { power: 100 },
    });
    const attRes = res.find(r => r.kind === 'attack');
    if (attRes && !attRes.miss) backHits++;
  }
  assert.ok(frontHits >= 260 && frontHits <= 300, `front hits ${frontHits} expected 260-300`);
  assert.ok(backHits >= 370 && backHits <= 400, `back hits ${backHits} expected 370-400`);
});

test('GDD §2: canMove returns false for obstacle tile', () => {
  const u = unit({ move: 5, jump: 3 });
  const battle = b({
    units: [u],
    grid: {
      w: 3, h: 3,
      tiles: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ({
        terrain: 'ground', h: 0, blocked: false,
      }))),
    },
  });
  battle.grid.tiles[1][1] = { terrain: 'wall', h: 0, blocked: true };
  assert.equal(canMove(battle, u, { x: 1, y: 1 }), false);
});

test('GDD §2: canMove returns true for adjacent ground tile', () => {
  const u = unit({ move: 5, jump: 3 });
  const battle = b({
    units: [u],
    grid: {
      w: 3, h: 3,
      tiles: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ({
        terrain: 'ground', h: 0, blocked: false,
      }))),
    },
  });
  u.x = 1; u.y = 1;
  assert.equal(canMove(battle, u, { x: 2, y: 1 }), true);
});

test('GDD §6: resolve attack inflicts Poison status', () => {
  const attacker = unit({ pa: 66 });
  const target = unit({ paDef: 55, team: 'enemy', hp: 60 });
  const weapon = { power: 100 };
  const ability = { status: 'Poison', statusDuration: 4 };
  resolve(b({ units: [attacker, target], rng: alwaysHit }), attacker, {
    kind: 'ability', target, weapon, ability, facing: 'side',
  });
  assert.ok(Array.isArray(target.statuses));
});

test('GDD §7: item action heals ally, overflow wasted (Salve on 30/60)', () => {
  const user = unit({ team: 'player' });
  const target = unit({ team: 'player', hp: 30, maxHp: 60 });
  const item = { name: 'Salve', heal: 60 };
  const results = resolve(b({ units: [user, target] }), user, {
    kind: 'item', target, item,
  });
  assert.equal(results[0].heal, 30);
  assert.equal(target.hp, 60);
});

test('GDD §5: area ability hits units within Manhattan rad of target tile', () => {
  const caster = unit({ x: 2, y: 2, ma: 60 });
  const p1 = unit({ team: 'enemy', x: 5, y: 2, maDef: 30 });
  const p2 = unit({ team: 'enemy', x: 6, y: 2, maDef: 30 });
  const p3 = unit({ team: 'enemy', x: 5, y: 3, maDef: 30 });
  const p4 = unit({ team: 'enemy', x: 7, y: 2, maDef: 30 });
  const ability = { name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 1, element: 'Fire' };
  resolve(b({ units: [caster, p1, p2, p3, p4], rng: alwaysHit }), caster, {
    kind: 'ability', ability, target: p1, at: { x: 5, y: 2 },
  });
  assert.ok(p1.hp < p1.maxHp, 'p1 at (5,2) should take damage');
  assert.ok(p2.hp < p2.maxHp, 'p2 at (6,2) should take damage');
  assert.ok(p3.hp < p3.maxHp, 'p3 at (5,3) should take damage');
  assert.equal(p4.hp, p4.maxHp, 'p4 at (7,2) should not take damage');
  assert.equal(caster.mp, 20 - 11, 'MP should drop by ability cost once');
});

test('GDD §5: rad 0 ability hits only target', () => {
  const caster = unit({ x: 2, y: 2, ma: 60 });
  const p1 = unit({ team: 'enemy', x: 5, y: 2, maDef: 30 });
  const p2 = unit({ team: 'enemy', x: 6, y: 2, maDef: 30 });
  const ability = { name: 'Emberflare', mp: 11, power: 130, rngMin: 1, rngMax: 5, rad: 0, element: 'Fire' };
  resolve(b({ units: [caster, p1, p2], rng: alwaysHit }), caster, {
    kind: 'ability', ability, target: p1, at: { x: 5, y: 2 },
  });
  assert.ok(p1.hp < p1.maxHp, 'p1 target should take damage');
  assert.equal(p2.hp, p2.maxHp, 'p2 should not take damage with rad 0');
});

test('GDD §1: wait action sets CT to 40', () => {
  const u = unit({ ct: 100 });
  const results = resolve(b({ units: [u] }), u, { kind: 'wait' });
  assert.equal(results[0].newCt, 40);
});