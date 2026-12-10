import test from 'node:test'; import assert from 'node:assert/strict';
import { startBattle, battleUpdate, command, serialize } from '../src/battle/engine.js';
import { newState } from '../src/core/state.js'; import { get } from '../src/data/maps/index.js';
import { on, clear } from '../src/core/events.js';
const party = () => newState().party;

test('startBattle places party and enemy units at their scripted start positions (GDD §12)', () => {
  const b = startBattle('b1', party(), { seed: 1 });
  const map = get('b1');
  for (const p of map.partyStart) {
    const u = b.units.find(u => u.id === p.id);
    assert.ok(u, `party unit ${p.id} exists`);
    assert.equal(u.x, p.start.x, `${p.id} x`);
    assert.equal(u.y, p.start.y, `${p.id} y`);
  }
  map.enemies.forEach((e, i) => {
    const id = `${e.id}-${i}`;
    const u = b.units.find(u => u.id === id);
    assert.ok(u, `enemy ${id} exists`);
    assert.equal(u.x, e.start.x, `${id} x`);
    assert.equal(u.y, e.start.y, `${id} y`);
  });
});

test('enemy turns run inside battleUpdate; b.waiting set when player turn (ARCHITECTURE §engine)', () => {
  const b = startBattle('b1', party(), { seed: 1 });
  b.phase = 'playing';
  for (let i = 0; i < 500 && !b.waiting; i++) battleUpdate(b, 0.1);
  assert.equal(b.waiting, true, 'b.waiting true after enemy turns');
  assert.equal(b.active.team, 'player', 'active team is player');
});

test('out-of-range command returns ok false and enemy hp unchanged', () => {
  const b = startBattle('b1', party(), { seed: 1 });
  b.phase = 'playing';
  for (let i = 0; i < 500 && !b.waiting; i++) battleUpdate(b, 0.1);
  const player = b.units.find(u => u.team === 'player' && u.hp > 0);
  const enemies = b.units.filter(u => u.team === 'enemy' && u.hp > 0);
  const far = enemies.reduce((a, b) => Math.abs(a.x - player.x) + Math.abs(a.y - player.y) > Math.abs(b.x - player.x) + Math.abs(b.y - player.y) ? a : b);
  const before = far.hp;
  const r = command(b, { kind: 'attack', target: far });
  assert.equal(r.ok, false, 'out of range returns ok false');
  assert.equal(far.hp, before, 'enemy hp unchanged');
});

const policy = (b) => {
  const u = b.active;
  const enemies = b.units.filter(x => x.team === 'enemy' && x.hp > 0);
  if (!enemies.length) return { kind: 'wait', facing: 'S' };
  const d = (e) => Math.abs(e.x - u.x) + Math.abs(e.y - u.y);
  const nearest = enemies.reduce((a, e) => (d(e) < d(a) ? e : a));
  if (d(nearest) === 1) return { kind: 'attack', target: nearest };
  if (!u.turn?.moved) return { kind: 'move', toward: nearest };
  return { kind: 'wait', facing: 'S' };
};
// One step of a battle: tick, or give the active unit a command; a refused command ends its turn.
const step = (b, act) => {
  if (!b.waiting) return battleUpdate(b, 0.1);
  const a = act(b);
  if (a.kind === 'move') { // walk as far as the engine allows toward the target, best tiles first
    const u = b.active, t = a.toward, d = (p) => Math.abs(p.x - t.x) + Math.abs(p.y - t.y);
    const tiles = [];
    for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++) if (dx || dy) tiles.push({ x: u.x + dx, y: u.y + dy });
    tiles.sort((p, q) => d(p) - d(q));
    if (tiles.some((to) => d(to) < d(u) && command(b, { kind: 'move', to }).ok)) return;
  } else if (command(b, a).ok) return;
  command(b, { kind: 'wait', facing: 'S' });
};

test('victory on b2 when all enemies defeated', () => {
  const b = startBattle('b2', party(), { seed: 2 });
  b.phase = 'playing';
  for (const u of b.units) if (u.team === 'enemy') u.hp = 1;
  for (const u of b.units) if (u.team === 'player') { u.hp = 9999; u.maxHp = 9999; }
  for (let i = 0; i < 3000 && b.phase !== 'victory'; i++) {
    step(b, policy);
  }
  assert.equal(b.phase, 'victory', 'battle reaches victory phase');
});

test('defeat on b2 when all players defeated', () => {
  const b = startBattle('b2', party(), { seed: 3 });
  b.phase = 'playing';
  for (const u of b.units) if (u.team === 'player') u.hp = 1;
  for (let i = 0; i < 3000 && b.phase !== 'defeat'; i++) {
    step(b, () => ({ kind: 'wait', facing: 'S' }));
  }
  assert.equal(b.phase, 'defeat', 'battle reaches defeat phase');
});

test('determinism: same seed produces identical serialized state after 200 steps', () => {
  const a = startBattle('b2', party(), { seed: 42 });
  const b = startBattle('b2', party(), { seed: 42 });
  a.phase = 'playing'; b.phase = 'playing';
  for (let i = 0; i < 200; i++) {
    step(a, policy);
    step(b, policy);
  }
  assert.equal(JSON.stringify(serialize(a)), JSON.stringify(serialize(b)), 'serialize matches');
});

test('charge ability: target hp unchanged after command, changes after battleUpdate ticks', () => {
  const b = startBattle('b1', party(), { seed: 5 });
  b.phase = 'playing';
  for (let i = 0; i < 500 && !b.waiting; i++) battleUpdate(b, 0.1);
  const me = b.active;
  const enemy = b.units.find(u => u.team === 'enemy' && u.hp > 0);
  enemy.x = me.x + 2; enemy.y = me.y;
  const flare = { id: 'test-charge', name: 'Test Charge', kind: 'Active', mp: 0, charge: 50, rngMin: 1, rngMax: 5, rad: 0, power: 100, element: 'Fire', status: null, kn: 0 };
  me.abilities = [flare];
  const before = enemy.hp;
  assert.equal(command(b, { kind: 'ability', ability: flare, target: enemy }).ok, true, 'in range: accepted');
  assert.equal(enemy.hp, before, 'enemy hp unchanged right after command');
  command(b, { kind: 'wait', facing: 'E' });
  for (let i = 0; i < 100 && enemy.hp === before; i++) battleUpdate(b, 0.1);
  assert.notEqual(enemy.hp, before, 'enemy hp changed once the charge resolved');
});

test('player unit can attack again on its next turn', () => {
  const b = startBattle('b2', party(), { seed: 1 });
  b.phase = 'playing';
  for (let i = 0; i < 500 && !b.waiting; i++) battleUpdate(b, 0.1);
  const u = b.active;
  const enemy = b.units.find(x => x.team === 'enemy' && x.hp > 0);
  u.speed = 30; // outrank everyone so the next ready unit is u again
  enemy.x = u.x + 1; enemy.y = u.y;
  assert.equal(command(b, { kind: 'attack', target: enemy }).ok, true, 'first turn attack accepted');
  for (let i = 0; i < 2000 && !(b.waiting && b.active === u); i++) battleUpdate(b, 0.1);
  assert.equal(b.active, u, 'same unit is active again');
  assert.equal(u.turn.acted, false, 'acted flag cleared on new turn');
  assert.equal(u.turn.moved, false, 'moved flag cleared on new turn');
  assert.equal(command(b, { kind: 'attack', target: enemy }).ok, true, 'second turn attack accepted');
});

test('unit:damaged event fires with unitId, amount, killed fields', () => {
  clear();
  const got = [];
  on('unit:damaged', e => got.push(e));
  const b = startBattle('b2', party(), { seed: 6 });
  b.phase = 'playing';
  for (const u of b.units) if (u.team === 'enemy') u.hp = 1;
  for (const u of b.units) if (u.team === 'player') { u.hp = 9999; u.maxHp = 9999; }
  for (let i = 0; i < 3000 && b.phase !== 'victory'; i++) {
    step(b, policy);
  }
  assert.ok(got.length > 0, 'at least one unit:damaged event fired');
  assert.ok(typeof got[0].unitId !== 'undefined', 'got[0].unitId exists');
  assert.ok(typeof got[0].amount !== 'undefined', 'got[0].amount exists');
  assert.ok(typeof got[0].killed !== 'undefined', 'got[0].killed exists');
});