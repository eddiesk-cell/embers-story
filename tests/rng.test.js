import { test } from 'node:test';
import assert from 'node:assert/strict';

// ARCHITECTURE.md §src/core/rng.js: makeRng(seed) -> {next(), int(n), pick(arr), chance(p)}
// Battle determinism: same seed -> identical streams (ARCHITECTURE §seed=12345).
// The module does not exist yet; these tests are the spec. They must FAIL now.
const { makeRng } = await import('../src/core/rng.js');

test('ARCHITECTURE §rng: makeRng(seed) exposes next, int, pick, chance', () => {
  const rng = makeRng(12345);
  for (const fn of ['next', 'int', 'pick', 'chance']) {
    assert.equal(typeof rng[fn], 'function', `missing ${fn}()`);
  }
});

test('ARCHITECTURE §rng: same seed -> identical stream (battle determinism)', () => {
  const a = makeRng(12345);
  const b = makeRng(12345);
  const seq = (r) => Array.from({ length: 20 }, () => r.next());
  assert.deepEqual(seq(a), seq(b));
});

test('ARCHITECTURE §rng: next() returns float in [0,1) (terrain noise domain)', () => {
  const rng = makeRng(1);
  for (let i = 0; i < 100; i++) {
    const v = rng.next();
    assert.equal(typeof v, 'number');
    assert.ok(v >= 0 && v < 1, `next() = ${v} outside [0,1)`);
  }
});

test('ARCHITECTURE §rng: int(n) returns 0..n-1 integer', () => {
  const rng = makeRng(2);
  for (const n of [1, 2, 5, 100]) {
    for (let i = 0; i < 200; i++) {
      const v = rng.int(n);
      assert.ok(Number.isInteger(v), `int(${n}) = ${v} not integer`);
      assert.ok(v >= 0 && v < n, `int(${n}) = ${v} outside 0..${n - 1}`);
    }
  }
});

test('GDD §3 hit-chance rolls: chance(p) fires ~p% of the time (p=0.5)', () => {
  const rng = makeRng(3);
  let hits = 0;
  for (let i = 0; i < 1000; i++) if (rng.chance(0.5)) hits++;
  assert.ok(hits > 400 && hits < 600, `chance(0.5) hit ${hits}/1000`);
});

test('ARCHITECTURE §rng: chance edge cases p=0 never, p=1 always', () => {
  const rng = makeRng(4);
  for (let i = 0; i < 50; i++) {
    assert.equal(rng.chance(0), false);
    assert.equal(rng.chance(1), true);
  }
});

test('ARCHITECTURE §rng: pick(arr) always returns a member of arr', () => {
  const rng = makeRng(5);
  const arr = ['a', 'b', 'c'];
  for (let i = 0; i < 100; i++) assert.ok(arr.includes(rng.pick(arr)));
});

test('ARCHITECTURE §rng: pick covers every element (ties/coverage)', () => {
  const rng = makeRng(6);
  const arr = ['x', 'y', 'z'];
  const seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(rng.pick(arr));
  assert.deepEqual([...seen].sort(), ['x', 'y', 'z']);
});

test('ARCHITECTURE §rng: int(1) always 0 (edge: n=1, only one bucket)', () => {
  const rng = makeRng(7);
  for (let i = 0; i < 50; i++) assert.equal(rng.int(1), 0);
});

test('GDD §10 recruit seeds: seed = battleNumber*1000 + recruitIndex reproduces', () => {
  const seed = (b, i) => b * 1000 + i;
  const r1 = makeRng(seed(2, 1));
  const r2 = makeRng(seed(2, 1));
  assert.deepEqual([r1.next(), r1.next()], [r2.next(), r2.next()]);
});
