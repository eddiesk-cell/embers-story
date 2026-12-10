import * as THREE from 'three';
import { propTexture } from './textures.js';
import { PALETTE } from './palette.js';

const SIZES = {
  tree: [32, 48], 'dead-tree': [32, 48], rock: [24, 16],
  torch: [8, 24], fence: [32, 16], crate: [24, 24],
  pillar: [16, 32], house: [32, 32],
};
const BILLBOARD_KINDS = new Set(['tree', 'dead-tree', 'rock', 'torch', 'fence']);
const BLOCK_KINDS = new Set(['crate', 'pillar', 'house']);

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h >>> 0;
}

function rng(seed) {
  let s = seed >>> 0;
  return {
    next: () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int: (n) => Math.floor(((s = (s + 0x6d2b79f5) >>> 0), s) / 4294967296 * n),
  };
}

function px(g, col, x, y) {
  g.fillStyle = col;
  g.fillRect(x, y, 1, 1);
}

function crateTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = PALETTE['wood-mid'];
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = PALETTE['wood-dark'];
  g.fillRect(0, 0, 32, 2); g.fillRect(0, 30, 32, 2);
  g.fillRect(0, 0, 2, 32); g.fillRect(30, 0, 2, 32);
  for (let i = 0; i < 28; i++) {
    px(g, PALETTE['wood-dark'], 2 + i, 2 + i);
    px(g, PALETTE['wood-dark'], 29 - i, 2 + i);
  }
  for (const [x, y] of [[4, 4], [27, 4], [4, 27], [27, 27]]) px(g, PALETTE.slate, x, y);
  g.fillStyle = PALETTE['wood-dark'];
  g.globalAlpha = 0.4;
  g.fillRect(2, 28, 28, 2);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rockTexture(seed) {
  const c = document.createElement('canvas');
  c.width = 24; c.height = 16;
  const g = c.getContext('2d');
  const r = rng(seed);
  // Irregular outline: wider at bottom, narrower at top with jagged edges
  const shape = [];
  for (let x = 4; x <= 19; x++) {
    const topY = 3 + Math.floor(Math.sin(x * 1.2 + 0.5) * 2);
    const botY = 14 + Math.floor(Math.cos(x * 0.9) * 1.5);
    for (let y = topY; y <= botY; y++) shape.push([x, y]);
  }
  // Fill body with 3-band shading: stone-light top, stone-mid middle, slate bottom
  for (const [x, y] of shape) {
    const band = y <= 6 ? PALETTE['stone-light'] : y <= 10 ? PALETTE['stone-mid'] : PALETTE.slate;
    g.fillStyle = band;
    g.fillRect(x, y, 1, 1);
  }
  // Add noise speckles for texture
  for (let i = 0; i < 30; i++) {
    const sx = 5 + r.int(14), sy = 4 + r.int(10);
    if (shape.some(([x, y]) => x === sx && y === sy)) {
      const col = r.next() < 0.5 ? PALETTE['stone-light'] : PALETTE.slate;
      g.fillStyle = col;
      g.fillRect(sx, sy, 1, 1);
    }
  }
  // 2 cracks with ink
  for (let i = 0; i < 2; i++) {
    let cx = 7 + r.int(10), cy = 5 + r.int(8);
    g.fillStyle = PALETTE.ink;
    for (let j = 0; j < 5 + r.int(4); j++) {
      g.fillRect(cx, cy, 1, 1);
      cx += r.int(3) - 1;
      cy += r.int(2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rockBlock(seed) {
  const tex = rockTexture(seed);
  const r = rng(seed);
  const group = new THREE.Group();
  // Irregular stone: squashed box with uneven scaling
  const scaleX = 0.6 + r.next() * 0.2;
  const scaleY = 0.2 + r.next() * 0.1;
  const scaleZ = 0.5 + r.next() * 0.3;
  const geo = new THREE.BoxGeometry(scaleX, scaleY, scaleZ);
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = scaleY / 2;
  m.rotation.y = r.next() * Math.PI * 0.5;
  m.castShadow = true;
  group.add(m);
  return group;
}

function pillarTexture(seed) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 32;
  const g = c.getContext('2d');
  const r = rng(seed);
  g.fillStyle = PALETTE['stone-mid'];
  g.fillRect(0, 0, 16, 32);
  for (let y = 0; y < 32; y += 4) {
    for (let x = 0; x < 16; x++) {
      if (r.next() < 0.25) px(g, PALETTE['stone-light'], x, y + r.int(4));
    }
    g.fillStyle = PALETTE.slate;
    g.globalAlpha = 0.6;
    g.fillRect(0, y + 3, 16, 1);
    g.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wallTexture(seed) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = PALETTE.paper;
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = PALETTE['wood-dark'];
  g.fillRect(8, 0, 1, 32); g.fillRect(23, 0, 1, 32);
  g.fillRect(0, 16, 32, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function houseTexture(mapId, x, z) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  const r = rng(hashStr(`${mapId}:${x}:${z}`));
  const useBlue = r.next() < 0.5;
  const roofCol = useBlue ? PALETTE.blue : PALETTE.red;
  const roofLite = useBlue ? PALETTE['blue-light'] : PALETTE['red-light'];
  g.fillStyle = PALETTE.paper;
  g.fillRect(0, 16, 32, 16);
  g.fillStyle = PALETTE['wood-dark'];
  g.fillRect(8, 16, 1, 16); g.fillRect(23, 16, 1, 16);
  g.fillRect(0, 22, 32, 1);
  // Sloped roof: triangle from top center down to sides
  g.fillStyle = roofCol;
  for (let row = 0; row < 12; row++) {
    const y = 15 - row;
    const halfWidth = Math.floor((11 - row) * 32 / 24);
    g.fillRect(16 - halfWidth, y, halfWidth * 2, 1);
  }
  // Roof tile rows: horizontal bands of scallop tiles
  for (let row = 0; row < 12; row += 3) {
    const y = 15 - row;
    const halfWidth = Math.floor((11 - row) * 32 / 24);
    const left = 16 - halfWidth;
    for (let sx = left; sx < left + halfWidth * 2; sx += 4) {
      g.fillStyle = roofCol;
      g.fillRect(sx, y, 2, 2);
      g.fillStyle = roofLite;
      px(g, roofLite, sx + 1, y + 1);
      g.fillStyle = roofCol;
    }
  }
  // Ridge highlight at top
  g.fillStyle = roofLite;
  g.globalAlpha = 0.6;
  g.fillRect(14, 3, 4, 1);
  g.globalAlpha = 1;
  g.fillStyle = PALETTE['wood-dark'];
  g.fillRect(13, 24, 6, 8);
  px(g, PALETTE.gold, 18, 28);
  g.fillStyle = '#1e3a52';
  g.fillRect(5, 24, 6, 6);
  g.fillStyle = PALETTE['gold-light'];
  g.fillRect(7, 24, 1, 6);
  g.fillRect(5, 26, 6, 1);
  g.fillStyle = PALETTE.ink;
  g.globalAlpha = 0.25;
  g.fillRect(0, 16, 32, 2);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function contactShadow() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 16;
  const g = c.getContext('2d');
  for (let y = -4; y <= 4; y++) {
    for (let x = -8; x <= 8; x++) {
      if ((x / 8) ** 2 + (y / 4) ** 2 <= 1) {
        g.globalAlpha = 0.35;
        g.fillStyle = PALETTE.ink;
        g.fillRect(16 + x, 8 + y, 1, 1);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function billboard(kind) {
  const [w, h] = SIZES[kind];
  const tex = propTexture(kind);
  const geo = new THREE.PlaneGeometry(w / 32, h / 32);
  const mat = new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.5, side: THREE.DoubleSide, transparent: true,
  });
  mat.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.position.y = h / 64;
  mesh.onBeforeRender = (r, s, cam) => {
    const wp = new THREE.Vector3();
    mesh.getWorldPosition(wp);
    mesh.parent.rotation.y = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z);
  };
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

function crateBlock() {
  const tex = crateTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const geo = new THREE.BoxGeometry(0.75, 0.75, 0.75);
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.375;
  m.castShadow = true;
  const group = new THREE.Group();
  group.add(m);
  return group;
}

function pillarBlock(seed) {
  const tex = pillarTexture(seed);
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const geo = new THREE.BoxGeometry(0.75, 0.75, 0.75);
  const group = new THREE.Group();
  const r = rng(seed);
  const removed = r.int(2);
  for (let i = 0; i < 2; i++) {
    if (i === removed) continue;
    const m = new THREE.Mesh(geo, mat);
    m.position.y = 0.375 + i * 0.75;
    m.castShadow = true;
    group.add(m);
  }
  const rubbleMat = new THREE.MeshStandardMaterial({ color: PALETTE['stone-mid'] });
  const rubbleGeo = new THREE.BoxGeometry(0.25, 0.25, 0.25);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(rubbleGeo, rubbleMat);
    m.position.set((r.next() - 0.5) * 0.8, 0.125, (r.next() - 0.5) * 0.8);
    m.rotation.y = r.next() * Math.PI;
    group.add(m);
  }
  return group;
}

function houseBlock(mapId, x, z) {
  const tex = houseTexture(mapId, x, z);
  const wallTex = wallTexture(hashStr(`${mapId}:${x}:${z}`));
  const group = new THREE.Group();
  const r = rng(hashStr(`${mapId}:${x}:${z}`));
  const useBlue = r.next() < 0.5;
  const roofCol = useBlue ? PALETTE.blue : PALETTE.red;
  const roofLite = useBlue ? PALETTE['blue-light'] : PALETTE['red-light'];

  // Wall box: plain sides, door texture on front face only
  const materials = [
    new THREE.MeshStandardMaterial({ map: wallTex }),
    new THREE.MeshStandardMaterial({ map: wallTex }),
    new THREE.MeshStandardMaterial({ map: wallTex }),
    new THREE.MeshStandardMaterial({ map: wallTex }),
    new THREE.MeshStandardMaterial({ map: tex }),
    new THREE.MeshStandardMaterial({ map: wallTex }),
  ];
  const wallGeo = new THREE.BoxGeometry(0.8, 0.5, 0.8);
  const wall = new THREE.Mesh(wallGeo, materials);
  wall.position.y = 0.25;
  wall.castShadow = true;
  group.add(wall);

  // Sloped roof: two angled planes meeting at ridge
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofCol,
    roughness: 0.8,
    metalness: 0.1,
  });
  const roofGeo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    // Left slope
    -0.45, 0.5, 0.45,   -0.45, 0.5, -0.45,   0, 0.75, 0,
    -0.45, 0.5, 0.45,   0, 0.75, 0,   0, 0.75, 0,
    // Right slope
    0.45, 0.5, 0.45,   0.45, 0.5, -0.45,   0, 0.75, 0,
    0.45, 0.5, 0.45,   0, 0.75, 0,   0, 0.75, 0,
  ]);
  roofGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  group.add(roof);

  return group;
}

export function prop(kind, mapId = '', x = 0, z = 0) {
  if (kind === 'crate') return crateBlock();
  if (kind === 'pillar') return pillarBlock(hashStr(`${mapId}:${x}:${z}`));
  if (kind === 'house') return houseBlock(mapId, x, z);
  if (kind === 'rock') return rockBlock(hashStr(`${mapId}:${x}:${z}`));
  const g = billboard(kind);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.5),
    new THREE.MeshBasicMaterial({ map: contactShadow(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  g.add(shadow);
  return g;
}