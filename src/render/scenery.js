import * as THREE from 'three';
import { prop } from '../art/props.js';
import { PALETTE } from '../art/palette.js';

const PLANS = {
  b1: [
    ...side(-2.5, 'z'), ...side(13.5, 'z'), ...side(-2.5, 'x'), ...side(13.5, 'x'),
    [-2.5, -2.5, 'house'], [13.5, -2.5, 'tree'], [-2.5, 13.5, 'tree'], [13.5, 13.5, 'crate'],
    [-4.5, 6, 'house'], [6, -4.5, 'crate'], [6, 14.5, 'dead-tree'], [-4.5, 9, 'crate'],
  ],
};

function side(fixed, axis) {
  const kinds = axis === 'z'
    ? ['house', 'tree', 'dead-tree', 'fence', 'crate', 'rock', 'tree']
    : ['tree', 'fence', 'crate', 'rock', 'house', 'dead-tree', 'tree'];
  const out = [];
  for (let i = 0; i < 7; i++) {
    const along = -0.5 + i * 2.2;
    const x = axis === 'z' ? fixed : along;
    const z = axis === 'z' ? along : fixed;
    if (x > -1.5 && x < 12.5 && z > -1.5 && z < 12.5) continue;
    out.push([x, z, kinds[i]]);
  }
  return out;
}

function groundPlane(map, scene) {
  const [w, h] = map.size;
  const ext = 20;
  const geo = new THREE.PlaneGeometry(w + ext * 2, h + ext * 2);
  const mat = new THREE.MeshStandardMaterial({ color: PALETTE.grass });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(w / 2, 0, h / 2);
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