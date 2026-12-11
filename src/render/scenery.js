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
  // B2 forest ravine: the party opens at 0,2, so the far band is z -4..-1 at x -9..6.
  b2: [
    [-4.5, -1.5, 'tree'], [-2.5, -1.5, 'tree'], [-0.5, -1.5, 'tree'], [2.5, -1.5, 'tree'],
    [-6.5, -2.5, 'tree'], [-3.5, -2.5, 'dead-tree'], [-1.5, -2.5, 'tree'], [4.5, -2.5, 'dead-tree'],
    [-5.5, -3.5, 'dead-tree'], [-2.5, -3.5, 'tree'], [0.5, -3.5, 'tree'], [3.5, -3.5, 'dead-tree'],
    // Rocks along the ravine lip
    [-4.5, -4.5, 'rock'], [-1.5, -4.5, 'rock'], [1.5, -4.5, 'rock'], [5.5, -4.5, 'rock'],
    // Trees down the left flank, inside the visible band
    [-1.5, 0.5, 'tree'], [-1.5, 2.5, 'dead-tree'], [-1.5, 4.5, 'tree'],
  ],
  // B3 river crossing: party opens at 6,5; the far band is z -5..-1 across x -6..12.
  b3: [
    [-2.5, -1.5, 'tree'], [0.5, -1.5, 'tree'], [3.5, -1.5, 'dead-tree'], [6.5, -1.5, 'tree'], [9.5, -1.5, 'tree'],
    [-4.5, -2.5, 'dead-tree'], [-1.5, -2.5, 'tree'], [2.5, -2.5, 'dead-tree'], [5.5, -2.5, 'tree'], [8.5, -2.5, 'tree'], [11.5, -2.5, 'dead-tree'],
    [-5.5, -3.5, 'tree'], [-2.5, -3.5, 'dead-tree'], [1.5, -3.5, 'tree'], [4.5, -3.5, 'dead-tree'], [7.5, -3.5, 'tree'], [10.5, -3.5, 'tree'],
    // Rocks in the ford
    [-3.5, -4.5, 'rock'], [0.5, -4.5, 'rock'], [5.5, -4.5, 'rock'], [9.5, -4.5, 'rock'],
    // Fences along the near bank
    [-2.5, 0.5, 'fence'], [-2.5, 2.5, 'fence'], [-2.5, 4.5, 'fence'], [-2.5, 6.5, 'fence'],
    // Trees down the left flank
    [-1.5, 8.5, 'tree'], [-1.5, 10.5, 'dead-tree'],
  ],
  // B4 ruined chapel at night: party opens at 7,12, so the far band is z 0..11 at x -9..-1.
  b4: [
    [-2.5, 0.5, 'pillar'], [-2.5, 2.5, 'pillar'], [-2.5, 4.5, 'pillar'], [-2.5, 6.5, 'pillar'],
    [-4.5, 1.5, 'dead-tree'], [-4.5, 5.5, 'dead-tree'], [-4.5, 8.5, 'dead-tree'],
    [-5.5, 3.5, 'tree'], [-5.5, 6.5, 'tree'], [-6.5, 9.5, 'dead-tree'],
    // Torches line the nave
    [-2.5, 9.5, 'torch'], [-2.5, 10.5, 'torch'], [-2.5, 8.5, 'torch'], [-2.5, 7.5, 'torch'],
    // Rubble and rock
    [-3.5, 10.5, 'rock'], [-6.5, 11.5, 'rock'], [-4.5, 12.5, 'rock'], [-7.5, 12.5, 'rock'],
    // Crates by the chapel wall
    [-3.5, 13.5, 'crate'], [-5.5, 13.5, 'crate'],
  ],
  // B5 burning gate: party opens at 7,12; far band z 0..15 at x -10..-1.
  b5: [
    [-2.5, 0.5, 'pillar'], [-2.5, 3.5, 'pillar'], [-2.5, 6.5, 'pillar'], [-2.5, 9.5, 'pillar'],
    [-4.5, 1.5, 'dead-tree'], [-4.5, 5.5, 'dead-tree'], [-4.5, 8.5, 'dead-tree'], [-4.5, 11.5, 'dead-tree'],
    [-5.5, 3.5, 'tree'], [-5.5, 7.5, 'dead-tree'], [-6.5, 10.5, 'tree'],
    // Torches either side of the gate
    [-2.5, 12.5, 'torch'], [-2.5, 13.5, 'torch'], [-2.5, 11.5, 'torch'], [-2.5, 10.5, 'torch'],
    // Ember-lit rocks and crates
    [-3.5, 14.5, 'rock'], [-6.5, 13.5, 'rock'], [-4.5, 15.5, 'rock'], [-7.5, 14.5, 'rock'],
    [-3.5, 16.5, 'crate'], [-5.5, 16.5, 'crate'],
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
  // Off-board cells have no tile, so they rest on the ground plane, not on the clamped edge
  // tile's height (clamping lifted scenery a whole unit above the grass).
  const fx = Math.floor(x), fz = Math.floor(z);
  if (fx < 0 || fz < 0 || fx > w - 1 || fz > h - 1) return 0;
  return map.heights[fz][fx] || 0;
}