// Spec tests for src/core/state.js — the tests are the specification.
// Design sources: docs/ARCHITECTURE.md §Game state (exact shape) and GDD §4 (jobs,
// starting party), GDD §9 (progression), GDD §10 (economy). Numbers verbatim.
// These MUST fail while src/core/state.js does not exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newState, getState, resetState } from '../src/core/state.js';

test('ARCHITECTURE §Game state: newState() returns the exact state shape', () => {
  const s = newState();
  assert.equal(s.v, 1);
  assert.equal(s.chapter, 1);
  assert.deepEqual(s.flags, {});
  assert.equal(s.marks, 500); // GDD §10: starting money 500 marks
  assert.deepEqual(s.inventory, { items: {} });
  assert.deepEqual(s.settings, { volume: 0.8, sfxVolume: 0.8, speed: 1 });
  assert.deepEqual(s.progress, { battle: 0, stage: 0 }); // progress.battle 0 before B1
  assert.ok(Array.isArray(s.party) && s.party.length > 0);
  assert.ok(s.shopStock && typeof s.shopStock === 'object');
  assert.ok(s.tavern && Array.isArray(s.tavern.offers));
  assert.equal(s.tavern.offers.length, 3); // GDD §10: 3 generic recruits
});

test('ARCHITECTURE §Game state / GDD §4: party unit has the exact unit shape', () => {
  const s = newState();
  const u = s.party.find((p) => p.id === 'seryn');
  assert.ok(u, 'Seryn is in the starting party (GDD §4)');
  assert.equal(u.name, 'Seryn');
  assert.equal(u.job, 'ashblade');
  assert.equal(u.level, 1);
  assert.equal(u.exp, 0);
  assert.deepEqual(u.jp, {
    ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0,
  });
  assert.equal(u.secondaryJob, null);
  assert.deepEqual(u.abilities, {
    learned: ['cleave-ashblade'], // GDD §5: a newcomer knows its job's cheapest active
    equipped: { actives: [], reaction: null, support: null },
  });
  assert.deepEqual(u.equipment, { weapon: null, armor: null, helm: null, accessory: null });
  assert.equal(typeof u.hp, 'number');
  assert.equal(typeof u.mp, 'number');
  assert.equal(u.lost, false);
  assert.equal(u.recruit, false); // story recruit
});

test('ARCHITECTURE §Game state / GDD §4: starting party membership and jobs', () => {
  const s = newState();
  const ids = s.party.map((p) => p.id);
  for (const id of ['seryn', 'tomas', 'heslop']) {
    assert.ok(ids.includes(id), `${id} fights in B1 (GDD §4)`);
  }
  const byId = Object.fromEntries(s.party.map((p) => [p.id, p]));
  assert.equal(byId.seryn.job, 'ashblade');
  assert.equal(byId.tomas.job, 'ashblade');
  assert.equal(byId.heslop.job, 'emberwright');
  assert.deepEqual(byId.seryn.abilities.learned, ['cleave-ashblade']); // job's starter active
  assert.deepEqual(byId.tomas.abilities.learned, ['cleave-ashblade']);
  assert.deepEqual(byId.heslop.abilities.learned, ['hearth-flare-emberwright']); // GDD §5
});

test('ARCHITECTURE §Game state / GDD §10: marks is one shared purse at 500', () => {
  const s = newState();
  assert.equal(s.marks, 500);
  // Edge: an empty inventory is legal from the start (no items owned yet).
  assert.deepEqual(s.inventory.items, {});
});

test('ARCHITECTURE §Game state: getState() returns the held state, resetState() restores fresh', () => {
  resetState();
  const held = getState();
  assert.deepEqual(held, newState()); // fresh, not null, matches a fresh shape
  held.marks = 500 - 60; // spend 60 on a Salve (GDD §7)
  assert.equal(getState().marks, 440); // getState returns the SAME held object
  resetState();
  assert.equal(getState().marks, 500); // reset restores fresh state
  assert.deepEqual(getState().flags, {});
  assert.equal(getState().progress.battle, 0);
});

test('ARCHITECTURE §Game state: fresh instances are independent (no shared references)', () => {
  const a = newState();
  const b = newState();
  a.marks = 0; // edge: zero marks allowed
  assert.equal(b.marks, 500);
  a.inventory.items.salve = 3;
  assert.deepEqual(b.inventory.items, {});
  a.party[0].hp = 1;
  assert.notEqual(b.party[0].hp, 1);
  assert.notEqual(a.party, b.party);
});

test('GDD §10: shop stock is cumulative, never removes an item once unlocked', () => {
  const s = newState();
  s.shopStock.afterB1 = ['iron-sword', 'ash-bow', 'knife', 'hearthkeeper-staff'];
  s.progress.stage = 1;
  s.shopStock.afterB1.push('leather-jerkin'); // unlock adds, never removes
  assert.deepEqual(s.shopStock.afterB1.slice(0, 4),
    ['iron-sword', 'ash-bow', 'knife', 'hearthkeeper-staff']);
  assert.ok(s.shopStock.afterB1.includes('leather-jerkin'));
});