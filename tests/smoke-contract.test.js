import { test } from 'node:test';
import { execSync } from 'node:child_process';
import assert from 'node:assert';

test('smoke.mjs exits 0 on sandbox scene', () => {
  execSync('node tools/smoke.mjs sandbox', { stdio: 'inherit' });
});

test('smoke.mjs exits non-zero on missing scene', () => {
  assert.throws(() => execSync('node tools/smoke.mjs __no_such_scene__', { stdio: 'inherit' }), (err) => {
    assert.ok(err.status !== 0, `expected non-zero exit, got ${err.status}`);
    return true;
  });
});