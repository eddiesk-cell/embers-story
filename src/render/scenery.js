import * as THREE from 'three';
import { prop } from '../art/props.js';
import { PALETTE } from '../art/palette.js';

// The battle camera frames the ACTIVE UNIT and tracks it every frame (battle.js), so what
// the opening view sees is a band around that unit, not the whole board. B1 opens on the
// village party at 0,6; the visible far ground is the band z < -2 at x -6.5..-2.5. Anything
// placed at z 13.5+ falls off the near edge of frame and is never seen.
const PLANS = {
  b1: [
    // Village on the visible far side, houses grouped
    [-4.5, -2.5, 'house'], [-2.5, -2.5, 'house'], [-6.5, -2.5, 'house'],
    [-4.5, -4.5, 'house'],
    // Fences along board sides (outside the play area)
    [-2.5, 0.5, 'fence'], [-2.5, 2.5, 'fence'], [-2.5, 4.5, 'fence'], [-2.5, 6.5, 'fence'], [-2.5, 8.5, 'fence'],
    [13.5, 0.5, 'fence'], [13.5, 2.5, 'fence'], [13.5, 4.5, 'fence'], [13.5, 6.5, 'fence'], [13.5, 8.5, 'fence'],
    // Crates beside houses
    [-3.5, -3.5, 'crate'], [-5.5, -3.5, 'crate'], [-0.5, -3.5, 'crate'],
    // Trees around the village and board edges
    [-6.5, -4.5, 'tree'], [4.5, -4.5, 'tree'], [-6.5, 0.5, 'tree'], [-6.5, 4.5, 'tree'],
    [-4.5, 10.5, 'dead-tree'], [-2.5, 10.5, 'dead-tree'], [13.5, 10.5, 'tree'],
    // Rocks scattered
    [-4.5, 6, 'rock'], [-4.5, 9, 'rock'], [6, -6.5, 'rock'], [10.5, -4.5, 'rock'],
  ],
};

function groundPlane(map, scene) {
  const [w, h] = map.size;
  const ext = 20;
  const geo = new THREE.PlaneGeometry(w + ext * 2, h + ext * 2);
  const mat = new THREE.MeshStandardMaterial({ color: PALETTE['grass-mid'] });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(w / 2, -0.05, h / 2);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

export function buildScenery(map, scene) {
  const group = new THREE.Group();
  scene.add(group);
  groundPlane(map, scene);
  for (const [x, z, kind] of PLANS[map.id] || []) {
    const p = prop(kind, map.id, x, z);
    p.userData.prop = kind;
    p.position.set(x, groundY(map, x, z), z);
    group.add(p);
  }
  return group;
}

function groundY(map, x, z) {
  const [w, h] = map.size;
  const gx = Math.min(w - 1, Math.max(0, Math.floor(x)));
  const gz = Math.min(h - 1, Math.max(0, Math.floor(z)));
  return map.heights[gz][gx] || 0;
}