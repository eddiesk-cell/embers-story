import * as THREE from 'three';
import { terrainTextureVariants, terrainSideTexture, updateAnimated } from '../art/textures.js';

const KINDS = new Set(['grass', 'dirt', 'stone', 'moss', 'sand', 'water', 'lava']);

function kindColor(kind) {
  const c = { grass: 0x4a7a3a, dirt: 0x8a7a5a, stone: 0x7a7a7a, moss: 0x3a6a3a, sand: 0xd4b483, water: 0x4a6a9a, lava: 0xff4400 };
  return c[kind] || 0x808080;
}

const stableHash = (x, y) => {
  let n = Math.imul(x * 374761393 + y * 668265263, 2246822519);
  n ^= n >>> 13;
  return (n >>> 0) >>> 0;
};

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
  const texCache = new Map();
  let hasDOM = typeof document !== 'undefined';

  function getTopMat(kind, variant) {
    const key = `top:${kind}:${variant}`;
    if (matCache.has(key)) return matCache.get(key);
    let mat;
    if (hasDOM) {
      try {
        const variants = terrainTextureVariants(kind, map.id);
        const tex = variants[variant % variants.length];
        if (tex) {
          mat = new THREE.MeshLambertMaterial({ map: tex });
          matCache.set(key, mat);
          return mat;
        }
      } catch { hasDOM = false; }
    }
    mat = new THREE.MeshLambertMaterial({ color: kindColor(kind) });
    matCache.set(key, mat);
    return mat;
  }

  function getSideMat(kind, variant) {
    const key = `side:${kind}:${variant}`;
    if (matCache.has(key)) return matCache.get(key);
    let mat;
    if (hasDOM) {
      try {
        const tex = terrainSideTexture(kind, map.id);
        if (tex) {
          mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
          matCache.set(key, mat);
          return mat;
        }
        const variants = terrainTextureVariants(kind, map.id);
        const topTex = variants[variant % variants.length];
        if (topTex) {
          mat = new THREE.MeshBasicMaterial({ map: topTex, color: 0xb8b8b8, side: THREE.DoubleSide });
          matCache.set(key, mat);
          return mat;
        }
      } catch { hasDOM = false; }
    }
    const base = kindColor(kind);
    mat = new THREE.MeshBasicMaterial({ color: ((base >> 16 & 0xff) * 0.72 << 16) | ((base >> 8 & 0xff) * 0.72 << 8) | (base & 0xff) * 0.72 | 0, side: THREE.DoubleSide });
    matCache.set(key, mat);
    return mat;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hv = Math.max(heights[y][x], 0);
      const slabH = hv > 0 ? hv : 0.5;
      const top = hv;
      const cx = x + 0.5;
      const cy = top;
      const cz = y + 0.5;
      const kind = kinds[y][x];
      const variant = stableHash(x, y) & 3;

      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      const groups = [];
      let vertCount = 0;
      let idxCount = 0;

      const topMat = getTopMat(kind, variant);
      const sideMat = getSideMat(kind, variant);

      // Top face: CCW from above (normal +Y)
      positions.push(
        cx - 0.5, cy, cz - 0.5,
        cx - 0.5, cy, cz + 0.5,
        cx + 0.5, cy, cz + 0.5,
        cx + 0.5, cy, cz - 0.5
      );
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(vertCount, vertCount + 1, vertCount + 2, vertCount, vertCount + 2, vertCount + 3);
      groups.push({ start: idxCount, count: 6, matIndex: 0 });
      idxCount += 6;
      vertCount += 4;

      const nb = [
        { dx: 0, dz: -1, n: [0, 0, -1] },
        { dx: 1, dz: 0,  n: [1, 0, 0] },
        { dx: 0, dz: 1,  n: [0, 0, 1] },
        { dx: -1, dz: 0, n: [-1, 0, 0] },
      ];

      for (let d = 0; d < 4; d++) {
        const nx = x + nb[d].dx;
        const nz = y + nb[d].dz;
        const nh = (nx >= 0 && nx < w && nz >= 0 && nz < h) ? heights[nz][nx] : -0.5;
        const diff = top - nh;
        if (diff <= 0.001) continue;

        const ex = cx + nb[d].dx * 0.5, ez = cz + nb[d].dz * 0.5; // the shared edge, not the tile centre
        const bottomY = top - diff;
        if (nb[d].dx !== 0) {
          positions.push(ex, top, cz - 0.5, ex, top, cz + 0.5, ex, bottomY, cz + 0.5, ex, bottomY, cz - 0.5);
        } else {
          positions.push(cx - 0.5, top, ez, cx + 0.5, top, ez, cx + 0.5, bottomY, ez, cx - 0.5, bottomY, ez);
        }
        normals.push(...nb[d].n, ...nb[d].n, ...nb[d].n, ...nb[d].n);
        uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
        indices.push(vertCount, vertCount + 1, vertCount + 2, vertCount, vertCount + 2, vertCount + 3);
        groups.push({ start: idxCount, count: 6, matIndex: 1 });
        idxCount += 6;
        vertCount += 4;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeBoundingSphere();
      geo.addGroup(groups[0].start, groups[0].count, 0);
      if (groups.length > 1) {
        const sideGroup = groups.slice(1).reduce((acc, g) => {
          if (acc.length === 0) return [g];
          const last = acc[acc.length - 1];
          if (last.start + last.count === g.start && last.matIndex === g.matIndex) {
            last.count += g.count;
          } else {
            acc.push({ ...g });
          }
          return acc;
        }, []);
        for (const g of sideGroup) geo.addGroup(g.start, g.count, 1);
      }

      const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.tile = { x, y, h: hv };
      group.add(mesh);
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
    scene.remove(group);
  }

  return { update, dispose };
}