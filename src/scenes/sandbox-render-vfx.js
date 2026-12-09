// m-render-vfx sandbox: dark stage, unit planes on tiles, fires events to show vfx.
import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';
import { emit } from '../core/events.js';
import { attachVfx } from '../render/vfx.js';

export async function create(ctx) {
  const { THREE: T, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  // ground plane
  const geo = new THREE.PlaneGeometry(10, 10);
  const mat = new THREE.MeshBasicMaterial({ color: PALETTE.slate });
  const ground = new THREE.Mesh(geo, mat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // grid helper
  const grid = new THREE.GridHelper(8, 8, PALETTE['stone-mid'], PALETTE['stone-mid']);
  grid.position.y = 0.01;
  scene.add(grid);

  // unit planes (billboards) at tile positions
  const units = new Map();
  const unitTex = (() => {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 48;
    const g = c.getContext('2d');
    g.fillStyle = PALETTE['skin-l2']; g.fillRect(10, 4, 12, 12);
    g.fillStyle = PALETTE['cloth-navy']; g.fillRect(8, 16, 16, 16);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    return t;
  })();
  const unitGeo = new THREE.PlaneGeometry(0.8, 1.2);
  const positions = [[2, 2], [5, 3], [3, 5]];
  positions.forEach(([x, y], i) => {
    const m = new THREE.MeshBasicMaterial({ map: unitTex, transparent: true });
    const mesh = new THREE.Mesh(unitGeo, m);
    mesh.position.set(x * T.TILE_SIZE ?? x, 0.6, y);
    mesh.position.set(x, 0.6, y);
    scene.add(mesh);
    units.set('u' + i, { pos: { x, y } });
  });

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(3, 6, 8);
  cam.lookAt(3, 0.5, 3);

  const vfx = attachVfx(scene, { units, camera: cam });

  // persistent burst so screenshot always captures VFX
  vfx.burst('hit', new THREE.Vector3(2, 1, 2), 2);
  vfx.burst('fire', new THREE.Vector3(5, 1, 3), 2);
  vfx.burst('heal', new THREE.Vector3(3, 1, 5), 2);
  vfx.number(new THREE.Vector3(2, 1, 2), 12, false);
  vfx.number(new THREE.Vector3(5, 1, 3), 27, true);

  // fire sample events on a timer
  let timer = 0;
  let fired = false;
  const events = [
    () => emit('unit:damaged', { unitId: 'u0', amount: 12, source: 'u1', killed: false }),
    () => emit('unit:damaged', { unitId: 'u1', amount: 27, source: 'u0', killed: true }),
    () => emit('ability:cast', { unitId: 'u0', abilityId: 'fire', targetId: 'u2' }),
    () => emit('ability:cast', { unitId: 'u1', abilityId: 'heal', targetId: 'u0' }),
    () => emit('unit:healed', { unitId: 'u0', amount: 8 }),
    () => emit('ability:cast', { unitId: 'u2', abilityId: 'ice', targetId: 'u1' }),
    () => emit('level:up', { unitId: 'u0', level: 2 }),
  ];

  function update(dt) {
    // keep bursts alive for screenshot
    vfx.bursts.forEach(b => { b.age = Math.min(b.age, b.life * 0.3); });
    vfx.numbers.forEach(n => { n.age = Math.min(n.age, n.life * 0.3); });
    timer += dt;
    if (timer > 0.8) {
      timer = 0;
      events[(update.i = ((update.i ?? -1) + 1) % events.length)]();
    }
    // billboards face camera
    units.forEach((u, id) => {
      const mesh = scene.children.find(c => c.material?.map === unitTex && c.position.x === u.pos.x && c.position.z === u.pos.y);
      if (mesh) mesh.quaternion.copy(cam.quaternion);
    });
    vfx.update(dt);
  }

  return {
    scene,
    camera: cam,
    update,
    dispose() {
      vfx.dispose();
      geo.dispose(); mat.dispose();
      unitGeo.dispose(); unitTex.dispose();
      scene.children.forEach(c => { if (c.material?.map === unitTex) c.material.dispose(); });
    },
  };
}