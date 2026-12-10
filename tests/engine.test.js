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
  let idx = 0;
  for (const e of map.enemies) {
    for (let i = 0; i < (e.n || 1); i++) {
      const id = `${e.id}-${i}`;
      const u = b.units.find(u => u.id === id);
      assert.ok(u, `enemy ${id} exists`);
      assert.equal(u.x, e.start.x, `${id} x`);
      assert.equal(u.y, e.start.y, `${id} y`);
      idx++;
    }
  }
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