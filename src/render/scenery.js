import * as THREE from 'three';
import { prop } from '../art/props.js';

// Battle 1: village outskirts at dawn. A village ring stands on ground just past the
// board edge, so nothing sits on a tile a unit can walk on; the road (y 5-6) stays clear.
const PLANS = {
  b1: [
    ...side(-2.5, 'z'), ...side(13.5, 'z'), ...side(-2.5, 'x'), ...side(13.5, 'x'),
    [-2.5, -2.5, 'house'], [13.5, -2.5, 'tree'], [-2.5, 13.5, 'tree'], [13.5, 13.5, 'crate'],
    [-4.5, 6, 'house'], [6, -4.5, 'crate'], [6, 14.5, 'dead-tree'], [-4.5, 9, 'crate'],
  ],
};

// Ring of scenery along one edge; axis 'z' varies z at fixed x, 'x' varies x at fixed z.
// Corners of the board are skipped so the play area stays open from every angle.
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

export function buildScenery(map, scene) {
  const group = new THREE.Group();
  scene.add(group);
  for (const [x, z, kind] of PLANS[map.id] || []) {
    const p = prop(kind, map.id, x, z);
    p.userData.prop = kind;
    p.position.set(x, groundY(map, x, z), z);
    group.add(p);
  }
  return group;
}

// Ground beyond the board edge: flat, at the neighbouring tile height, so nothing floats.
function groundY(map, x, z) {
  const [w, h] = map.size;
  const gx = Math.min(w - 1, Math.max(0, Math.floor(x)));
  const gz = Math.min(h - 1, Math.max(0, Math.floor(z)));
  return map.heights[gz][gx] || 0;
}