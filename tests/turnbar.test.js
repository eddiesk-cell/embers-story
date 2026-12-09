// t-turnbar-test — tests are the spec for src/ui/turnbar.js (GDD §1, §11 T6).
// ARCHITECTURE line 131: createTurnBar(layer) -> {update(units), dispose()}; line 179:
// "Turn strip reflects CT order after tick". Design numbers from GDD §1 verbatim:
// living unit gains Speed CT/tick; acts at CT >= 100; tie-break higher Speed -> lower y
// -> lower x -> player before enemy; after turn CT - 100, +20 no-move, +20 no-act (Wait
// keeps 40); "UI computes the next 12 turns by simulating rule 2, assuming every unit
// moves and acts", shown "as a scrolling strip of unit portraits", recomputed after every
// action; it is a guide, not a real prediction. T6: strip must be visible.
// Module does not exist yet; these tests MUST FAIL now. No DOM/WebGL: the layer stub
// counts only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTurnBar } from '../src/ui/turnbar.js';

// Stub layer: counts children added/removed so tests can prove strip content changed.
const makeLayer = () => {
  const layer = { added: 0, removed: 0, children: [] };
  layer.appendChild = (c) => { layer.children.push(c); layer.added++; };
  layer.removeChild = (c) => { layer.children = layer.children.filter(x => x !== c); layer.removed++; };
  return layer;
};

// Unit stub per GDD §1 / ct.test.js convention.
const U = (o = {}) => ({ hp: 10, speed: 5, ct: 0, side: 'player', y: 0, x: 0, ...o });

// GDD §1: strip shows the next 12 turns simulated assuming every unit moves and acts.
// With distinct speeds, order must be by CT reachability: highest speed acts first.
test('GDD §1: update(units) orders strip by CT simulation — highest Speed acts first', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  const slow = U({ speed: 10, ct: 0, y: 2 });
  const fast = U({ speed: 30, ct: 0, y: 0 });
  bar.update([slow, fast]);
  // Strip must contain both units; the first entry must be the fast unit.
  const order = bar.order ? bar.order() : stripOrder(layer);
  assert.equal(order.length > 0, true, 'strip rendered nothing');
  assert.equal(order[0], fast, 'fast unit must lead the simulated strip');
  bar.dispose();
});

// GDD §1: ties break by higher Speed -> lower y -> lower x -> player before enemy.
test('GDD §1: tie-break order — Speed, then y, then x, then player before enemy', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  // Equal CT and equal Speed: lower y first.
  const hiY = U({ speed: 5, ct: 50, y: 3 });
  const loY = U({ speed: 5, ct: 50, y: 1 });
  bar.update([hiY, loY]);
  assert.equal(stripOrder(layer)[0], loY, 'equal CT+Speed: lower y must act first');

  // Equal CT, Speed, y: lower x first.
  const hiX = U({ speed: 5, ct: 50, y: 1, x: 4 });
  const loX = U({ speed: 5, ct: 50, y: 1, x: 0 });
  bar.update([hiX, loX]);
  assert.equal(stripOrder(layer)[0], loX, 'equal CT+Speed+y: lower x must act first');

  // Equal CT, Speed, y, x: player before enemy.
  const enemy = U({ speed: 5, ct: 50, y: 1, x: 0, side: 'enemy' });
  const player = U({ speed: 5, ct: 50, y: 1, x: 0, side: 'player' });
  bar.update([enemy, player]);
  assert.equal(stripOrder(layer)[0], player, 'equal CT+Speed+position: player before enemy');
  bar.dispose();
});

// GDD §1: the strip is a guide — simulation assumes every unit moves and acts, so the
// original CT values are NOT mutated by update().
test('GDD §1: update() is a guide simulation — does not mutate unit CT', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  const u = U({ speed: 20, ct: 90 });
  bar.update([u]);
  assert.equal(u.ct, 90, 'update() mutated the unit CT (strip is a simulation, not state)');
  assert.equal(Number.isInteger(u.ct), true);
  bar.dispose();
});

// GDD §1: dead units are excluded; a unit at CT >= 100 leads.
test('GDD §1 edge: dead unit excluded; unit at CT >= 100 acts first', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  const ready = U({ speed: 5, ct: 100, y: 1 });
  const dead = U({ speed: 9, ct: 0, hp: 0, y: 0 }); // higher speed but KO'd
  bar.update([dead, ready]);
  assert.equal(stripOrder(layer)[0], ready, 'KO unit with higher Speed must not lead');
  assert.equal(stripOrder(layer).includes(dead), false, 'dead unit shown in strip');
  bar.dispose();
});

// GDD §1 edge: empty list renders an empty strip, no throw.
test('GDD §1 edge: update([]) renders empty strip without throwing', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  bar.update([]);
  assert.equal(stripOrder(layer).length, 0, 'empty input produced entries');
  bar.dispose();
});

// GDD §1 line 27: "The UI computes the next 12 turns" — units repeat, so 3 living
// units yield EXACTLY 12 entries; higher Speed acts more often.
test('GDD §1: 3 units yield exactly 12 entries; higher Speed appears more often', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  const fast = U({ speed: 30, ct: 0 });
  const mid = U({ speed: 25, ct: 0, side: 'enemy' });
  const slow = U({ speed: 20, ct: 0 });
  bar.update([fast, mid, slow]);
  const order = stripOrder(layer);
  assert.equal(order.length, 12, `strip length ${order.length}, expected exactly 12`);
  const count = (u) => order.filter((x) => x === u).length;
  assert.ok(count(fast) > count(slow), `Speed-30 appeared ${count(fast)}x, Speed-20 ${count(slow)}x`);
  bar.dispose();
});

// GDD §11 T6: after update with living units the strip must be visible (non-empty content
// rendered onto the layer); dispose() clears it.
test('GDD §11 T6: strip is visible after update; dispose clears it', () => {
  const layer = makeLayer();
  const bar = createTurnBar(layer);
  bar.update([U({ speed: 10, ct: 40 })]);
  assert.ok(layer.children.length > 0 || stripOrder(layer).length > 0, 'T6: strip not visible');
  bar.dispose();
  assert.equal(layer.children.length, 0, 'dispose left strip children on the layer');
});

// ARCHITECTURE line 131: createTurnBar returns {update, dispose} functions.
test('ARCHITECTURE line 131: createTurnBar(layer) returns {update, dispose} functions', () => {
  const bar = createTurnBar(makeLayer());
  assert.equal(typeof bar.update, 'function');
  assert.equal(typeof bar.dispose, 'function');
  bar.dispose();
});

// Reads strip order from the rendered children: each child carries its unit (shortcut:
// implementers may expose order() instead; both shapes accepted).
function stripOrder(layer) {
  if (layer.children.length && layer.children[0]?.unit) return layer.children.map(c => c.unit);
  if (layer.children.length && layer.children[0]?.userData?.unit) return layer.children.map(c => c.userData.unit);
  return [];
}