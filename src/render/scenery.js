import * as THREE from 'three';
import { prop } from '../art/props.js';
import { PALETTE } from '../art/palette.js';

const PLANS = {
  b1: [
    // Village cluster behind far rows (y 13.5) — houses grouped
    [-2.5, 13.5, 'house'], [0.5, 13.5, 'house'], [3.5, 13.5, 'house'],
    [-1.5, 15.5, 'house'], [1.5, 15.5, 'house'],
    // Fences along board sides (x -2.5 and x 13.5, outside the play area)
    [-2.5, 0.5, 'fence'], [-2.5, 2.5, 'fence'], [-2.5, 4.5, 'fence'], [-2.5, 6.5, 'fence'], [-2.5, 8.5, 'fence'],
    [13.5, 0.5, 'fence'], [13.5, 2.5, 'fence'], [13.5, 4.5, 'fence'], [13.5, 6.5, 'fence'], [13.5, 8.5, 'fence'],
    // Crates beside houses
    [-3.5, 14.5, 'crate'], [-0.5, 14.5, 'crate'], [2.5, 14.5, 'crate'],
    // Trees around the village and board edges
    [-2.5, 16.5, 'tree'], [4.5, 15.5, 'tree'], [6.5, 14.5, 'tree'], [8.5, 15.5, 'tree'],
    [-4.5, -2.5, 'tree'], [-2.5, -2.5, 'dead-tree'], [6, -4.5, 'tree'], [13.5, -2.5, 'dead-tree'],
    [13.5, 10.5, 'tree'], [-2.5, 10.5, 'dead-tree'],
    // Rocks scattered
    [6, 16.5, 'rock'], [10.5, 13.5, 'rock'], [-4.5, 6, 'rock'], [-4.5, 9, 'rock'],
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