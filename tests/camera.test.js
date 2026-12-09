import { test } from 'node:test';
import assert from 'node:assert/strict';

// ARCHITECTURE.md §src/render/camera.js: `battleCamera(scene) -> CameraRig`, `townCamera(scene) -> CameraRig`
// (scene cameras: battle orbit, town follow, story framing). Design numbers from:
// - ART §2 Grid: tile footprint 1.0 x 1.0 world units; grid up to 32x32.
// - ART §6: sun shadow camera ortho covers the battle grid (±18 units).
// - MASTERPLAN §look: "smooth camera rotation and zoom".
// - ARCHITECTURE §tests/camera.test.js: "camera rigs frame targets, respect resize".
// The module does not exist yet; these tests are the spec. They must FAIL now.
// CameraRig contract tested here (ARCHITECTURE §file map): frame(target), update(dt),
// resize(w, h), dispose() — the same shape scenes expose ({scene, camera, update, dispose}).

const { battleCamera, townCamera } = await import('../src/render/camera.js');

// Stub scene: tracks lookAt so we can prove the rig frames its target.
function stubScene() {
  const s = { lastLookAt: null };
  return {
    scene: s,
    lookAt: (x, y, z) => { s.lastLookAt = { x, y, z }; },
  };
}

test('ARCHITECTURE §camera.js: battleCamera/townCamera return rigs with the scene contract', () => {
  for (const [name, make] of [['battleCamera', battleCamera], ['townCamera', townCamera]]) {
    const rig = make(stubScene().scene);
    for (const fn of ['frame', 'update', 'resize', 'dispose']) {
      assert.equal(typeof rig?.[fn], 'function', `${name}() rig missing ${fn}()`);
    }
    rig.dispose();
  }
});

test('ARCHITECTURE §camera.js: battle rig orbits — update(dt) moves the camera along its arc', () => {
  const { scene, lookAt } = stubScene();
  const rig = battleCamera(scene);
  const t = { x: 0, y: 0, z: 0 };
  rig.frame(t);
  const before = { x: rig.camera.position.x, z: rig.camera.position.z };
  rig.update(1 / 60);
  rig.update(1 / 60);
  const after = { x: rig.camera.position.x, z: rig.camera.position.z };
  assert.notDeepEqual(before, after, 'battle camera never orbits (MASTERPLAN §look: smooth camera rotation)');
  assert.ok(Number.isFinite(after.x) && Number.isFinite(after.z), 'orbit produced NaN position');
  assert.ok(lookAt.mock.calls.length > 0, 'battle rig never aims at the framed target');
});

test('ARCHITECTURE §camera.js: town rig follows — update(dt) after frame() moves camera toward target', () => {
  const { scene } = stubScene();
  const rig = townCamera(scene);
  rig.frame({ x: 4, y: 0, z: -4 });
  const p0 = { ...rig.camera.position };
  rig.update(0.5);
  const p1 = { ...rig.camera.position };
  const moved = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  assert.ok(moved > 0, 'town camera is static (must follow the walking party)');
  assert.ok(moved <= 1e3, 'town follow jumps absurd distance in one step');
});

test('ART §2 Grid: rigs work at grid edge coordinates (tiles span ±16 for 32x32 grid)', () => {
  // Tile footprint 1.0 world unit, grid up to 32x32 -> corners at ±16.
  const edge = { x: -16, y: 0, z: 16 };
  const b = battleCamera(stubScene().scene);
  b.frame(edge); b.update(1 / 60);
  assert.ok(Number.isFinite(b.camera.position.x), 'battle camera NaN at grid corner');
  const t = townCamera(stubScene().scene);
  t.frame(edge); t.update(0.5);
  assert.ok(Number.isFinite(t.camera.position.x), 'town camera NaN at grid corner');
});

test('ARCHITECTURE §resize: resize(w,h) updates camera aspect and survives 0-size', () => {
  const rig = battleCamera(stubScene().scene);
  rig.resize(1280, 720);
  assert.ok(Math.abs(rig.camera.aspect - 1280 / 720) < 1e-6, 'resize did not set aspect to w/h');
  rig.resize(800, 600);
  assert.ok(Math.abs(rig.camera.aspect - 800 / 600) < 1e-6, 'second resize ignored');
  rig.resize(0, 0); // edge case: must not throw or produce NaN
  assert.ok(Number.isFinite(rig.camera.aspect), 'resize(0,0) broke aspect');
});

test('ARCHITECTURE §dispose: rig.dispose() is safe and idempotent', () => {
  const rig = townCamera(stubScene().scene);
  rig.frame({ x: 0, y: 0, z: 0 });
  rig.dispose();
  rig.dispose(); // second call must not throw
  // dispose on a rig that was never framed must not throw either
  townCamera(stubScene().scene).dispose();
});