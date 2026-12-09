import { test } from 'node:test';
import assert from 'node:assert/strict';

// ARCHITECTURE.md §src/render/camera.js: `battleCamera(scene) -> CameraRig`, `townCamera(scene) -> CameraRig`
// (scene cameras: battle orbit, town follow, story framing). Design numbers from:
// - ART §2 Grid: tile footprint 1.0 x 1.0 world units; grid up to 32x32.
// - ART §6: sun shadow camera ortho covers the battle grid (±18 units).
// - MASTERPLAN §look: "smooth camera rotation and zoom".
// - ARCHITECTURE §tests/camera.test.js: "camera rigs frame targets, respect resize".
// - review r1: the battle camera is still until the player turns it — rotate(±1) = 90°
//   about grid centre eased in ~0.3 s, zoom(±1) steps 3 levels and stops at the ends,
//   four rotations return home, fixed downward pitch 30°–45° in every view.
// The module does not exist yet; these tests are the spec. They must FAIL now.
// CameraRig contract tested here (ARCHITECTURE §file map + review r1): frame(target),
// update(dt), resize(w, h), dispose(), rotate(±1), zoom(±1) — the same shape scenes
// expose ({scene, camera, update, dispose}).

const { battleCamera, townCamera } = await import('../src/render/camera.js');

// Stub scene: tracks lookAt calls so we can prove the rig frames its target.
function stubScene() {
  const s = { lookAtCalls: [] };
  const scene = {
    lastLookAt: null,
    lookAt: (x, y, z) => { s.lookAtCalls.push({ x, y, z }); },
  };
  return { scene, calls: s.lookAtCalls };
}

test('ARCHITECTURE §camera.js + review r1: rigs expose the full contract incl. rotate/zoom', () => {
  for (const [name, make] of [['battleCamera', battleCamera], ['townCamera', townCamera]]) {
    const rig = make(stubScene().scene);
    for (const fn of ['frame', 'update', 'resize', 'dispose', 'rotate', 'zoom']) {
      assert.equal(typeof rig?.[fn], 'function', `${name}() rig missing ${fn}()`);
    }
    rig.dispose();
  }
});

test('review r1: battle camera is still until rotate — update(dt) with no rotate changes nothing', () => {
  const { scene } = stubScene();
  const rig = battleCamera(scene);
  rig.frame({ x: 0, y: 0, z: 0 });
  const before = { x: rig.camera.position.x, y: rig.camera.position.y, z: rig.camera.position.z };
  for (let i = 0; i < 60; i++) rig.update(1 / 60); // a full second of idle time
  assert.deepEqual(rig.camera.position, before, 'battle camera drifted without a rotate call');
});

test('review r1: rotate(+1) turns 90° about grid centre, eased in ~0.3 s', () => {
  const { scene } = stubScene();
  const rig = battleCamera(scene);
  rig.frame({ x: 0, y: 0, z: 0 });
  const startAngle = Math.atan2(rig.camera.position.z, rig.camera.position.x);
  const radius = Math.hypot(rig.camera.position.x, rig.camera.position.z);
  rig.rotate(+1);
  rig.update(1 / 60); // one frame into the ease: must not have reached 90° yet
  const midAngle = Math.atan2(rig.camera.position.z, rig.camera.position.x);
  const midTurn = ((midAngle - startAngle) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI) - Math.PI / 2;
  assert.ok(Math.abs(midTurn) < Math.PI / 2, 'rotate(+1) snapped instantly, no ease');
  for (let i = 0; i < 30; i++) rig.update(1 / 60); // ≥0.3 s total
  const after = { x: rig.camera.position.x, z: rig.camera.position.z };
  assert.ok(Math.hypot(after.x, after.z) - radius < 1e-6, 'rotate changed the orbit radius');
  const ref = battleCamera(stubScene().scene);
  ref.frame({ x: 0, y: 0, z: 0 });
  const refStart = { x: ref.camera.position.x, z: ref.camera.position.z };
  ref.rotate(+1);
  for (let i = 0; i < 30; i++) ref.update(1 / 60);
  const d0 = Math.atan2(refStart.z, refStart.x);
  const d1 = Math.atan2(ref.camera.position.z, ref.camera.position.x);
  const delta = ((d1 - d0) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI) - Math.PI / 2;
  assert.ok(Math.abs(Math.abs(delta) - Math.PI / 2) < 1e-3, `rotate(+1) turned ${delta * 180 / Math.PI}°, not 90°`);
});

test('review r1: four rotate(+1) calls return the camera to its starting position', () => {
  const { scene } = stubScene();
  const rig = battleCamera(scene);
  rig.frame({ x: 0, y: 0, z: 0 });
  const start = { x: rig.camera.position.x, z: rig.camera.position.z };
  for (let k = 0; k < 4; k++) {
    rig.rotate(+1);
    for (let i = 0; i < 30; i++) rig.update(1 / 60);
  }
  assert.ok(Math.hypot(rig.camera.position.x - start.x, rig.camera.position.z - start.z) < 1e-6,
    'four rotations did not return home');
});

test('review r1: zoom steps 3 levels and stops at both ends', () => {
  const { scene } = stubScene();
  const rig = battleCamera(scene);
  rig.frame({ x: 0, y: 0, z: 0 });
  const dist = () => rig.camera.position.length();
  const d0 = dist();
  rig.zoom(+1);
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
  const d1 = dist();
  rig.zoom(+1);
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
  const d2 = dist();
  assert.notEqual(d0, d1, 'zoom(+1) did nothing');
  assert.notEqual(d1, d2, 'zoom(+1) did nothing a second time');
  rig.zoom(+1); // edge: already at max, must stop
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
  assert.equal(dist(), d2, 'zoom past the max end kept moving');
  for (let k = 0; k < 6; k++) rig.zoom(-1); // edge: well past the min end
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
  const dMin = dist();
  rig.zoom(-1);
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
  assert.equal(dist(), dMin, 'zoom past the min end kept moving');
});

test('review r1: battle camera looks down at fixed pitch between 30° and 45° in every view', () => {
  const { scene } = stubScene();
  const rig = battleCamera(scene);
  rig.frame({ x: 0, y: 0, z: 0 });
  const pitch = () => {
    const p = rig.camera.position;
    const dx = p.x, dy = p.y, dz = p.z; // looking at the framed centre (origin)
    return Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
  };
  const views = [pitch()];
  for (const dir of [+1, -1, +1]) {
    rig.rotate(dir);
    for (let i = 0; i < 30; i++) rig.update(1 / 60);
    views.push(pitch());
  }
  rig.zoom(+1);
  for (let i = 0; i < 30; i++) rig.update(1 / 60);
  views.push(pitch());
  for (const v of views) {
    assert.ok(v >= 30 && v <= 45, `pitch ${v.toFixed(1)}° outside 30–45°`);
  }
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