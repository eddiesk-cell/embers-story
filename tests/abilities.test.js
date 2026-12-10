// t-abilities-test: tests are the SPEC for src/data/abilities.js (GDD §5).
// This file runs BEFORE the code exists; tests fail until it is written.
//
// Spec (from the brief): ABILITIES is the ability table; byJob(job) -> Ability[].
// Job ids are the GDD §4 names verbatim ("Ashblade" ... "Silkcut").
// Fields mirror the GDD §5 table columns, with the brief's short names:
//   id, job, name, kind ('Active'|'Reaction'|'Support'), jp, mp, charge,
//   rng: {min,max} (tiles), power (number), element, status (null = "—").
// Range strings "1", "2–5", "0", "1–2" parse to {min,max}; "—" is null.
// Ability ids are slugified names ("ember-cleave", "skyfall-full-power").
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { ABILITIES, byJob } = await import('../src/data/abilities.js');

const byName = name => ABILITIES.find(a => a.name === name);
const find = (job, name) => byJob(job).find(a => a.name === name);

const JOBS = ['Ashblade', 'Longshot', 'Hearthkeeper', 'Emberwright', 'Silkcut']; // GDD §4: exactly 5 jobs

// --- table shape ---------------------------------------------------------

test('GDD §5 table: every ability carries all spec fields, valid kind/range/power', () => {
  assert.ok(Array.isArray(ABILITIES) && ABILITIES.length > 0);
  const seen = new Set();
  for (const a of ABILITIES) {
    for (const k of ['id', 'job', 'name', 'kind', 'jp', 'mp', 'charge', 'rng', 'power', 'element', 'status']) {
      assert.ok(k in a, `${a.name} missing field ${k}`);
    }
    assert.ok(['Active', 'Reaction', 'Support'].includes(a.kind), `${a.name} kind ${a.kind}`);
    assert.ok(JOBS.includes(a.job), `${a.name} job ${a.job}`);
    assert.ok(Number.isInteger(a.jp) && a.jp >= 0, `${a.name} jp ${a.jp}`);
    assert.ok(Number.isInteger(a.mp) && a.mp >= 0, `${a.name} mp ${a.mp}`);
    assert.ok(Number.isInteger(a.charge) && a.charge >= 0, `${a.name} charge ${a.charge}`);
    if (a.rng !== null) {
      assert.ok(Number.isInteger(a.rng.min) && Number.isInteger(a.rng.max), `${a.name} rng`);
      assert.ok(a.rng.min >= 0 && a.rng.max >= a.rng.min, `${a.name} rng ${a.rng.min}-${a.rng.max}`);
    }
    assert.ok(a.power === null || (typeof a.power === 'number' && a.power >= 0), `${a.name} power ${a.power}`);
    assert.ok(!seen.has(a.id), `duplicate id ${a.id}`);
    seen.add(a.id);
  }
});

// --- Ashblade numbers -----------------------------------------------------

test('GDD §5 Ashblade: Cleave 100 JP / 6 MP / charge 0 / rng 1 / power 130 / no status', () => {
  const c = find('Ashblade', 'Cleave');
  assert.equal(c.kind, 'Active');
  assert.equal(c.jp, 100);
  assert.equal(c.mp, 6);
  assert.equal(c.charge, 0);
  assert.deepEqual(c.rng, { min: 1, max: 1 });
  assert.equal(c.power, 130);
  assert.equal(c.element, 'Neutral');
  assert.equal(c.status, null);
});

test('GDD §5 Ashblade: riposte is Reaction with 0 MP and 90 power', () => {
  const r = find('Ashblade', 'Riposte');
  assert.equal(r.kind, 'Reaction');
  assert.equal(r.mp, 0);
  assert.equal(r.power, 90);
  assert.equal(r.jp, 200);
});

// --- Longshot numbers (edge: max charge, charged ultimate) ---------------

test('GDD §5 Longshot: Skyfall, Full Power is the only charged Longshot ultimate — charge 40 / 26 MP / power 245', () => {
  const u = find('Longshot', 'Skyfall, Full Power');
  assert.equal(u.kind, 'Active');
  assert.equal(u.charge, 40);
  assert.equal(u.mp, 26);
  assert.equal(u.power, 245);
  assert.deepEqual(u.rng, { min: 3, max: 7 });
  assert.equal(u.element, 'Bolt');
  // edge: it is the max-charged ability of its job
  const maxCharge = Math.max(...byJob('Longshot').map(a => a.charge));
  assert.equal(u.charge, maxCharge);
});

test('GDD §5 Longshot: Vanish Step has power 0 (teleport, Haste 3) — zero power is legal', () => {
  const v = find('Longshot', 'Vanish Step');
  assert.equal(v.power, 0);
  assert.equal(v.mp, 8);
  assert.match(String(v.status), /Haste 3/);
});

// --- Hearthkeeper numbers (edge: 0-power heals/revives, charge 40) -------

test('GDD §5 Hearthkeeper: Mend 80 JP / 6 MP / power 110 / Holy, range 1–5', () => {
  const m = find('Hearthkeeper', 'Mend');
  assert.equal(m.jp, 80);
  assert.equal(m.mp, 6);
  assert.equal(m.power, 110);
  assert.equal(m.element, 'Holy');
  assert.deepEqual(m.rng, { min: 1, max: 5 });
});

test('GDD §5 Hearthkeeper: Last Rite has power 0 with Revive status — 0-power abilities exist', () => {
  const l = find('Hearthkeeper', 'Last Rite');
  assert.equal(l.power, 0);
  assert.match(String(l.status), /Revive/);
  assert.equal(l.mp, 22);
});

test('GDD §5 Hearthkeeper: Renewal is a delayed heal — charge 40 ticks', () => {
  assert.equal(find('Hearthkeeper', 'Renewal').charge, 40);
});

// --- Emberwright numbers (edge: max charge in the whole table) -----------

test('GDD §5 Emberwright: Ember Bolt 80 JP / 5 MP / power 160 / Fire, range 1–5', () => {
  const e = find('Emberwright', 'Ember Bolt');
  assert.equal(e.jp, 80);
  assert.equal(e.mp, 5);
  assert.equal(e.power, 160);
  assert.equal(e.element, 'Fire');
  assert.deepEqual(e.rng, { min: 1, max: 5 });
});

test('GDD §5 Emberwright: Emberfall charge 60 is the max charge in the ability table', () => {
  const f = find('Emberwright', 'Emberfall');
  assert.equal(f.charge, 60);
  assert.equal(f.power, 320);
  const maxCharge = Math.max(...ABILITIES.map(a => a.charge));
  assert.equal(f.charge, maxCharge);
});

// --- Silkcut numbers ------------------------------------------------------

test('GDD §5 Silkcut: Back Cut 80 JP / 5 MP / power 120 / crit 2.0', () => {
  const b = find('Silkcut', 'Back Cut');
  assert.equal(b.jp, 80);
  assert.equal(b.mp, 5);
  assert.equal(b.power, 120);
  assert.equal(b.crit, 2.0);
});

// --- byJob behaviour ------------------------------------------------------

test('GDD §5: byJob returns its job\'s ability count (A9/L9/H8/E9/S9, 1 reaction + 1 support each), tagged job', () => {
  const COUNT = { Ashblade: 9, Longshot: 9, Hearthkeeper: 8, Emberwright: 9, Silkcut: 9 };
  for (const job of JOBS) {
    const list = byJob(job);
    assert.equal(list.length, COUNT[job], `${job} should have ${COUNT[job]} abilities`);
    assert.ok(list.every(a => a.job === job));
    assert.equal(list.filter(a => a.kind === 'Reaction').length, 1, `${job} reactions`);
    assert.equal(list.filter(a => a.kind === 'Support').length, 1, `${job} supports`);
  }
});

test('GDD §5: byJob unknown job returns empty array (no throw)', () => {
  assert.deepEqual(byJob('Nope'), []);
});