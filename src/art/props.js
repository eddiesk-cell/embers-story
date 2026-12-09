import * as THREE from 'three';
import { propTexture } from './textures.js';

const BILLBOARD_KINDS = new Set(['tree', 'dead-tree', 'rock', 'torch', 'crate', 'fence', 'pillar', 'house']);
const BLOCK_KINDS = new Set(['crate', 'pillar']);

function billboard(kind) {
  const tex = propTexture(kind);
  const h = 1.5, w = 1;
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshLambertMaterial({
    map: tex, alphaTest: 0.5, side: THREE.DoubleSide, transparent: true,
  });
  mat.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.position.y = h / 2;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

function blocks(kind) {
  const group = new THREE.Group();
  const s = 0.75;
  const geo = new THREE.BoxGeometry(s, s, s);
  const mat = new THREE.MeshLambertMaterial({ color: '#6e4a2f' });
  const count = kind === 'pillar' ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = s / 2 + i * s;
    m.castShadow = true;
    group.add(m);
  }
  return group;
}

export function prop(kind, mapId = '') {
  if (BLOCK_KINDS.has(kind) && kind !== 'crate') return blocks(kind);
  return billboard(kind);
}