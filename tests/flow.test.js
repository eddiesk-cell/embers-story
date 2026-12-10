import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, nextScene, nextBattle } from '../src/core/flow.js';

const flags = (...ids) => {
  const flags = {};
  for (const id of ids) flags[id.toLowerCase()] = true;
  return { flags };
};

test('empty flags -> story S1', () => {
  assert.deepEqual(nextScene(flags()), { name: 'story', params: { story: 'S1' } });
});

test('s1 -> battle 1', () => {
  assert.deepEqual(nextScene(flags('s1')), { name: 'battle', params: { battle: 1 } });
});

test('s1,b1 -> story S2', () => {
  assert.deepEqual(nextScene(flags('s1', 'b1')), { name: 'story', params: { story: 'S2' } });
});

test('s1,b1,s2 -> worldmap and nextBattle 2', () => {
  assert.deepEqual(nextScene(flags('s1', 'b1', 's2')), { name: 'worldmap', params: {} });
  assert.equal(nextBattle(flags('s1', 'b1', 's2')), 2);
});

test('s1..b4,s5 -> story S6', () => {
  assert.deepEqual(nextScene(flags('s1', 'b1', 's2', 'b2', 's3', 'b3', 's4', 'b4', 's5')),
    { name: 'story', params: { story: 'S6' } });
});

test('s1..s6 -> worldmap, nextBattle 5', () => {
  assert.deepEqual(nextScene(flags('s1', 'b1', 's2', 'b2', 's3', 'b3', 's4', 'b4', 's5', 's6')),
    { name: 'worldmap', params: {} });
  assert.equal(nextBattle(flags('s1', 'b1', 's2', 'b2', 's3', 'b3', 's4', 'b4', 's5', 's6')), 5);
});

test('everything -> title', () => {
  assert.deepEqual(nextScene(flags(...ORDER)), { name: 'title', params: {} });
});

test('ORDER is the chapter order', () => {
  assert.deepEqual(ORDER, ['S1', 'B1', 'S2', 'B2', 'S3', 'B3', 'S4', 'B4', 'S5', 'S6', 'B5', 'S7']);
});