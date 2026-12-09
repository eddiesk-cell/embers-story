import * as THREE from 'three';
import { terrainTextureVariants, updateAnimated } from '../art/textures.js';

const KINDS = new Set(['grass', 'dirt', 'stone', 'moss', 'sand', 'water', 'lava']);

export function buildTerrain(map, scene) {
  const [w, h] = map.size;
  const { heights, kinds } = map;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hv = heights[y][x];
      if (hv % 0.5 !== 0) throw new Error(`height ${hv} not multiple of 0.5`);
      if (hv < 0 || hv > 4) throw new Error(`height ${hv} out of range 0..4`);
      if (!KINDS.has(kinds[y][x])) throw new Error(`unknown kind "${kinds[y][x]}"`);
    }
  }

  const group = new THREE.Group();
  scene.add(group);

  const blocks = [];
  const matCache = new Map();

  function getMat(kind) {
    if (matCache.has(kind)) return matCache.get(kind);
    const mat = new THREE.MeshLambertMaterial({ color: kindColor(kind) });
    matCache.set(kind, mat);
    return mat;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hv = heights[y][x];
      if (hv <= 0) continue;
      const kind = kinds[y][x];
      const geo = new THREE.BoxGeometry(1, hv, 1);
      const mat = getMat(kind);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, hv / 2, y);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.children.push(mesh);
      blocks.push({ mesh, x, y, kind, geometry: geo });
    }
  }

  let time = 0;

  function update(dt) {
    time += dt;
    updateAnimated(time);
  }

  function dispose() {
    for (const b of blocks) b.geometry.dispose();
    for (const [, mat] of matCache) mat.dispose();
    matCache.clear();
    blocks.length = 0;
    group.children.length = 0;
    scene.remove(group);
  }

  return { update, dispose };
}

function kindColor(kind) {
  const colors = { grass: 0x4a7a3a, dirt: 0x8a7a5a, stone: 0x7a7a7a, moss: 0x3a6a3a, sand: 0xd4b483, water: 0x4a6a9a, lava: 0xff4400 };
  return colors[kind] || 0x808080;
}