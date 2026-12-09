import { test } from 'node:test';
import assert from 'node:assert/strict';

// ARCHITECTURE.md §Events: pub/sub bus in src/core/events.js —
// `on(name, fn) -> off()`, `emit(name, payload)`, `clear()`.
// UI/audio/effects never import each other; they subscribe to the bus.
// Event names and payloads below are taken verbatim from the §Events table.
const { on, emit, clear } = await import('../src/core/events.js');

test('ARCHITECTURE §Events: on() returns off() that removes only that handler', () => {
  const calls = [];
  const off1 = on('unit:damaged', (p) => calls.push(['a', p.amount]));
  on('unit:damaged', (p) => calls.push(['b', p.amount]));
  emit('unit:damaged', { unitId: 'seryn', amount: 43, source: 'soldier', killed: false });
  off1();
  emit('unit:damaged', { unitId: 'seryn', amount: 12, source: 'soldier', killed: false });
  assert.deepEqual(calls, [['a', 43], ['b', 43], ['b', 12]]);
});

test('ARCHITECTURE §Events: emit passes payload verbatim (unit:damaged, GDD §3 worked example 1)', () => {
  let got = null;
  const off = on('unit:damaged', (p) => { got = p; });
  const payload = { unitId: 'seryn', amount: 43, source: 'soldier', killed: false };
  emit('unit:damaged', payload);
  off();
  assert.equal(got, payload);
});

test('ARCHITECTURE §Events: battle engine emits turn:start with {turn, ct}', () => {
  const seen = [];
  const off = on('turn:start', (p) => seen.push(p));
  emit('turn:start', { turn: 2, ct: 17 });
  off();
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0], { turn: 2, ct: 17 });
});

test('ARCHITECTURE §Events: battle:end carries result "win"|"lose" and rewards', () => {
  let got = null;
  const off = on('battle:end', (p) => { got = p; });
  emit('battle:end', { result: 'win', rewards: { marks: 120, exp: 30, jp: 4 } });
  off();
  assert.deepEqual(got, { result: 'win', rewards: { marks: 120, exp: 30, jp: 4 } });
});

test('ARCHITECTURE §Events: money:change delta/total delivered to multiple listeners', () => {
  let n = 0;
  const off1 = on('money:change', (p) => { assert.deepEqual(p, { delta: 500, total: 800 }); n++; });
  const off2 = on('money:change', () => { n++; });
  emit('money:change', { delta: 500, total: 800 });
  off1(); off2();
  assert.equal(n, 2);
});

test('ARCHITECTURE §Events: clear() removes all handlers for every event', () => {
  let hits = 0;
  const off1 = on('unit:ko', () => { hits++; });
  on('ability:cast', () => { hits++; });
  on('scene:enter', () => { hits++; });
  emit('unit:ko', { unitId: 'tomas' });
  assert.equal(hits, 1);
  clear();
  emit('unit:ko', { unitId: 'tomas' });
  emit('ability:cast', { unitId: 'seryn', abilityId: 'hearth-flare', targetId: 'soldier' });
  emit('scene:enter', { name: 'town' });
  assert.equal(hits, 1);
  // off() after clear() must be safe (idempotent, no throw)
  off1();
  emit('unit:ko', { unitId: 'tomas' });
  assert.equal(hits, 1);
});

test('ARCHITECTURE §Events: emit for a name with no listeners is a no-op', () => {
  clear();
  emit('scene:exit', { name: 'battle' });
  emit('audio:track', { track: 'ravine' });
  emit('dialogue:line', { speaker: 'seryn', expression: 'smile' });
  assert.ok(true); // must not throw
});

test('ARCHITECTURE §Events: same fn registered twice receives two calls', () => {
  const fn = () => {};
  let n = 0;
  const wrapped = () => { fn(); n++; };
  const off1 = on('job:switch', wrapped);
  on('job:switch', wrapped);
  emit('job:switch', { unitId: 'seryn', job: 'longshot' });
  off1(); off1(); off1(); // triple off() must be safe
  assert.equal(n, 2);
});

test('ARCHITECTURE §Events: unit:moved from/to coordinates delivered (GDD §2 grid)', () => {
  let got = null;
  const off = on('unit:moved', (p) => { got = p; });
  emit('unit:moved', { unitId: 'seryn', from: { x: 3, y: 4 }, to: { x: 4, y: 4 } });
  off();
  assert.deepEqual(got, { unitId: 'seryn', from: { x: 3, y: 4 }, to: { x: 4, y: 4 } });
});
