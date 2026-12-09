// t-palette-test: tests are the SPEC for src/art/palette.js (ART §1, §6-7).
// This file runs BEFORE the code exists; tests fail until it is written.
//
// Spec: exports PALETTE (master palette, ART §1 table) and
// grade(mapId) -> {tint, exposure, fog} (ART §1 table + §7 fog densities).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { PALETTE, grade } = await import('../src/art/palette.js');

// --- master palette ------------------------------------------------------

test('ART §1: PALETTE is an object of hex strings keyed by slot name', () => {
  assert.ok(PALETTE && typeof PALETTE === 'object');
  const keys = Object.keys(PALETTE);
  assert.ok(keys.length >= 40, `only ${keys.length} slots (ART §1 table has ~60)`);
  for (const k of keys) {
    assert.match(PALETTE[k], /^#[0-9a-f]{6}$/i, `slot ${k} = ${PALETTE[k]} not #rrggbb`);
  }
});

test('ART §1: exact slot hexes from the master table', () => {
  assert.equal(PALETTE['black (outline)'] ?? PALETTE.black, '#16101c');
  assert.equal(PALETTE.ink ?? PALETTE['ink'], '#241c2c');
  assert.equal(PALETTE['ember-glow'] ?? PALETTE.emberGlow, '#ffd766');
  assert.equal(PALETTE['grass-mid'] ?? PALETTE['grass-mid'], '#4a7a3a');
  assert.equal(PALETTE['grade-b1'] ?? PALETTE.gradeB1, '#ffdcb0');
  assert.equal(PALETTE.white ?? PALETTE['white'], '#ffffff');
});

test('ART §1: every slot is a master-palette hex (no ad-hoc colours)', () => {
  const allowed = new Set(Object.values(PALETTE));
  assert.ok(allowed.has('#16101c'), 'ink slot missing');
  assert.ok(allowed.has('#241c2c'));
  assert.ok(allowed.size === Object.keys(PALETTE).length, 'duplicate hex values');
});

// --- grade(): shape and per-map numbers ----------------------------------

test('ART §1: grade(mapId) returns {tint, exposure, fog} for every map', () => {
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5', 'town', 'world', 'title']) {
    const g = grade(id);
    assert.ok(g, `grade(${id}) returned nothing`);
    assert.match(g.tint, /^#[0-9a-f]{6}$/i, `grade(${id}).tint = ${g.tint}`);
    assert.equal(typeof g.exposure, 'number');
    assert.equal(typeof g.fog, 'number');
    assert.ok(g.fog >= 0, `grade(${id}).fog = ${g.fog} negative`);
  }
});

test('ART §1 grade table: tint and exposure per map, verbatim', () => {
  const table = {
    b1: { tint: '#ffdcb0', exposure: 1.15 },
    b2: { tint: '#cfe8d8', exposure: 1.0 },
    b3: { tint: '#ffb090', exposure: 0.95 },
    b4: { tint: '#7080c0', exposure: 0.8 },
    b5: { tint: '#ff9060', exposure: 1.0 },
    town: { tint: '#ffe8c8', exposure: 1.05 },
    world: { tint: '#e8d8b0', exposure: 1.0 },
    title: { tint: '#ffd8a8', exposure: 1.0 },
  };
  for (const [id, want] of Object.entries(table)) {
    const g = grade(id);
    assert.equal(g.tint.toLowerCase(), want.tint, `${id} tint`);
    assert.equal(g.exposure, want.exposure, `${id} exposure`);
  }
});

test('ART §7 fog table: fog density per map, verbatim (world = 0 edge case)', () => {
  const fog = { b1: 0.012, b2: 0.008, b3: 0.015, b4: 0.022, b5: 0.018, town: 0.006, world: 0, title: 0.01 };
  for (const [id, want] of Object.entries(fog)) {
    assert.equal(grade(id).fog, want, `${id} fog density`);
  }
});

test('ART §1: tint values are master-palette slots (§6/§7 reference them by name)', () => {
  const allowed = new Set(Object.values(PALETTE).map((h) => h.toLowerCase()));
  for (const id of ['b1', 'b2', 'b3', 'b4', 'b5', 'town', 'world', 'title']) {
    assert.ok(allowed.has(grade(id).tint.toLowerCase()), `grade(${id}).tint not in master palette`);
  }
});

test('edge: unknown mapId does not crash and returns a neutral grade', () => {
  for (const id of ['', 'nope', 'b6', 'B1']) {
    const g = grade(id);
    assert.ok(g, `grade(${JSON.stringify(id)}) returned nothing`);
    assert.equal(typeof g.exposure, 'number');
    assert.equal(typeof g.fog, 'number');
  }
});