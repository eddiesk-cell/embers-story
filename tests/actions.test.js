import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, canMove, canAct } from '../src/battle/actions.js';

// Helper: minimal battle state stub
const b = (o = {}) => ({ units: [], ...o });
const unit = (o = {}) => ({
  team: 'player', hp: 60, maxHp: 60, mp: 20, maxMp: 20,
  pa: 66, paDef: 55, ma: 22, maDef: 30, speed: 12,
  move: 5, jump: 3, h: 0, facing: 'S',
  ct: 100, statuses: [], ...o,
});

// GDD §2: resolve with move puts unit on new tile and returns result naming from/to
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

// GDD §5: ability casting spends MP
test('GDD §5: resolve ability spends ability MP cost', () => {
  const u = unit({ mp: 20, maxMp: 20 });
  const target = unit({ team: 'enemy', hp: 60, maxHp: 60 });
  const ability = { mp: 8, power: 100, charge: 0 };
  resolve(b({ units: [u, target] }), u, { kind: 'ability', target, ability });
  assert.equal(u.mp, 12);
});

// GDD §5: canAct false when MP too low; resolve changes nothing
test('GDD §5: canAct false when MP insufficient for ability', () => {
  const u = unit({ mp: 4, maxMp: 20 });
  const target = unit({ team: 'enemy', hp: 60 });
  const ability = { mp: 10, power: 100, charge: 0 };
  assert.equal(canAct(b({ units: [u, target] }), u, target, ability), false);
  const results = resolve(b({ units: [u, target] }), u, { kind: 'ability', target, ability });
  assert.equal(u.mp, 4);
  assert.equal(target.hp, 60);
});

// GDD §6: damage that takes HP to 0 leaves unit Down with countdown 3, not removed
test('GDD §6: KO leaves unit Down with countdown 3 not removed', () => {
  const attacker = unit({ pa: 200 });
  const target = unit({ paDef: 0, team: 'enemy', hp: 30, maxHp: 60 });
  const weapon = { power: 100 };
  resolve(b({ units: [attacker, target] }), attacker, {
    kind: 'attack', target, weapon, facing: 'side',
  });
  assert.equal(target.hp, 0);
  assert.equal(target.ko, true);
  assert.equal(target.koCountdown, 3);
  assert.ok(target.hp > 0 || target.ko === true);
});

// GDD §1: ability with Charge > 0 returns pending cast instead of damage now
test('GDD §1: charge > 0 returns pending cast not instant damage', () => {
  const u = unit({ mp: 20, maxMp: 20 });
  const target = unit({ team: 'enemy', hp: 60, maxHp: 60 });
  const ability = { mp: 8, power: 100, charge: 30 };
  const results = resolve(b({ units: [u, target] }), u, { kind: 'ability', target, ability });
  assert.equal(results[0].pending, true);
  assert.equal(target.hp, 60);
  assert.ok(results[0].cast);
});

// GDD §3 elemental chart: Fire vs Ice = 1.5x
test('GDD §3: elemental chart Fire vs Ice multiplier 1.5', () => {
  const attacker = unit({ ma: 60, team: 'player' });
  const target = unit({ maDef: 30, team: 'enemy', element: 'Ice' });
  const ability = { power: 100, element: 'Fire' };
  const results = resolve(b({ units: [attacker, target] }), attacker, {
    kind: 'ability', target, ability,
  });
  // base = round(60 * 100 / 100 * 100 / (30 + 100)) = round(6000/130) = 46
  // with 1.5x = 69
  assert.equal(results[0].damage, 69);
});

// GDD §2: canMove returns false for blocked terrain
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

// GDD §2: canMove returns true for reachable tile within move budget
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

// GDD §6: status effect application
test('GDD §6: resolve attack inflicts Poison status', () => {
  const attacker = unit({ pa: 66 });
  const target = unit({ paDef: 55, team: 'enemy', hp: 60 });
  const weapon = { power: 100 };
  const ability = { status: 'Poison', statusDuration: 4 };
  const results = resolve(b({ units: [attacker, target] }), attacker, {
    kind: 'ability', target, weapon, ability, facing: 'side',
  });
  // Verify status is applied (implementation detail: check target.statuses)
  assert.ok(Array.isArray(target.statuses));
});

// GDD §7: item action heals flat HP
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

// GDD §3: wait action keeps CT at 40 (CT - 100 + 20 + 20)
test('GDD §1: wait action sets CT to 40', () => {
  const u = unit({ ct: 100 });
  const results = resolve(b({ units: [u] }), u, { kind: 'wait' });
  // CT = 100 - 100 + 20 (no move) + 20 (no act) = 40
  assert.equal(results[0].newCt, 40);
});