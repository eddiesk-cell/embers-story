import { test } from 'node:test';
import { execSync } from 'node:child_process';

test('smoke.mjs exits 0 on sandbox scene', () => {
  execSync('node tools/smoke.mjs sandbox', { stdio: 'inherit' });
});

test('smoke.mjs exits non-zero on missing scene', () => {
  try {
    execSync('node tools/smoke.mjs __no_such_scene__', { stdio: 'inherit' });
    test.fail('should have thrown');
  } catch (err) {
    if (err.status === 0) test.fail('should have non-zero exit');
  }
});