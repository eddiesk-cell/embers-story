// t-jobs-test: tests are the SPEC for src/data/jobs.js (GDD §4).
// Must fail while the code does not exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { JOBS } = await import('../src/data/jobs.js');

// GDD §4 table, verbatim. Growth order: PA/MA/PAD/MAD/HP/MP/Spd.
const SPEC = {
  Ashblade:     { PA: 66, MA: 22, PAD: 55, MAD: 30, HP: 62, MP: 12, Spd: 12, growth: [4, 1, 4, 2, 9, 2, 1], move: 5, jump: 3 },
  Longshot:     { PA: 66, MA: 20, PAD: 44, MAD: 28, HP: 52, MP: 12, Spd: 16, growth: [3, 1, 3, 2, 7, 2, 2], move: 5, jump: 3 },
  Hearthkeeper: { PA: 34, MA: 58, PAD: 40, MAD: 52, HP: 46, MP: 40, Spd: 13, growth: [1, 4, 2, 4, 6, 7, 1], move: 4, jump: 2 },
  Emberwright:  { PA: 36, MA: 62, PAD: 38, MAD: 48, HP: 44, MP: 44, Spd: 14, growth: [1, 4, 2, 3, 5, 8, 1], move: 4, jump: 2 },
  Silkcut:      { PA: 66, MA: 24, PAD: 46, MAD: 32, HP: 50, MP: 16, Spd: 20, growth: [4, 1, 3, 2, 7, 3, 3], move: 6, jump: 4 },
};
const KEYS = ['PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];

test('GDD §4: exactly the 5 named jobs exist, no more', () => {
  assert.deepEqual(Object.keys(JOBS).sort(), Object.keys(SPEC).sort());
});

test('GDD §4: base stats at Lv1 match the table for every job', () => {
  for (const [job, s] of Object.entries(SPEC)) {
    for (const k of KEYS) {
      assert.equal(JOBS[job].base[k], s[k], `${job}.${k}`);
    }
  }
});

test('GDD §4: growth per level matches the table for every job', () => {
  for (const [job, s] of Object.entries(SPEC)) {
    assert.deepEqual(JOBS[job].growths.map(g => g.value !== undefined ? g.value : g), s.growth, `${job} growths`);
  }
});

test('GDD §4: move and jump match the table (edge: Silkcut is the only job with Move 6 / Jump 4)', () => {
  for (const [job, s] of Object.entries(SPEC)) {
    assert.equal(JOBS[job].move, s.move, `${job} move`);
    assert.equal(JOBS[job].jump, s.jump, `${job} jump`);
  }
  assert.equal(JOBS.Silkcut.jump, 4);
  assert.equal(JOBS.Hearthkeeper.jump, 2); // minimum in Ch.1
});

test('GDD §4 stat ceilings: base + 9 x growth equals the Lv10 table', () => {
  const ceilings = {
    Ashblade:     { PA: 102, MA: 31, PAD: 91, MAD: 48, HP: 143, MP: 30, Spd: 21 },
    Longshot:     { PA: 93, MA: 29, PAD: 71, MAD: 46, HP: 115, MP: 30, Spd: 34 },
    Hearthkeeper: { PA: 43, MA: 94, PAD: 58, MAD: 88, HP: 100, MP: 103, Spd: 22 },
    Emberwright:  { PA: 45, MA: 98, PAD: 56, MAD: 75, HP: 89, MP: 116, Spd: 23 },
    Silkcut:      { PA: 102, MA: 33, PAD: 73, MAD: 50, HP: 113, MP: 43, Spd: 47 },
  };
  for (const [job, c] of Object.entries(ceilings)) {
    for (let i = 0; i < KEYS.length; i++) {
      assert.equal(JOBS[job].base[KEYS[i]] + 9 * SPEC[job].growth[i], c[KEYS[i]], `${job} ceiling ${KEYS[i]}`);
    }
  }
});

test('GDD §4/§7: equipment slots match the table; every job has Acc', () => {
  assert.deepEqual(JOBS.Ashblade.equipment, ['Sword', 'Axe', 'Knife', 'Shield', 'Heavy armor', 'Helm', 'Acc']);
  assert.deepEqual(JOBS.Longshot.equipment, ['Bow', 'Knife', 'Crossbow', 'Light armor', 'Helm', 'Acc']);
  assert.deepEqual(JOBS.Hearthkeeper.equipment, ['Knife', 'Staff', 'Rod', 'Light armor', 'Helm', 'Acc']);
  assert.deepEqual(JOBS.Emberwright.equipment, ['Rod', 'Knife', 'Staff', 'Light armor', 'Helm', 'Acc']);
  assert.deepEqual(JOBS.Silkcut.equipment, ['Knife', 'Sword', 'Bow', 'Light armor', 'Helm', 'Acc']);
  for (const job of Object.values(JOBS)) {
    assert.ok(job.equipment.includes('Acc'));
    assert.ok(job.equipment.includes('Helm'));
  }
});