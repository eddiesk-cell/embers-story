import * as THREE from 'three';
import { terrainTexture, terrainTextureVariants, propTexture, updateAnimated } from '../art/textures.js';
import { PALETTE } from '../art/palette.js';

// Show all 4 variants of every kind, side faces, animated states, all 8 props.
const KINDS = ['grass', 'dirt', 'stone', 'moss', 'sand', 'water', 'lava', 'wood', 'roof'];
const VARIANTS = [0, 1, 2, 3];
const PROPS = ['tree', 'dead-tree', 'rock', 'crate', 'fence', 'pillar', 'torch', 'house'];
const MAP = 'b1';

function labelTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = PALETTE.white;
  g.font = '14px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 16);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const disposables = [];
  const scale = 6.0;
  const tileSpacing = 2.0 * scale;
  const rowSpacing = 3.0 * scale;

  // Grid: 9 kinds × 4 variants = 36 tiles
  const cols = KINDS.length;
  const offsetX = -((cols - 1) * tileSpacing) / 2;
  const offsetY = 8 * scale;

  for (let c = 0; c < cols; c++) {
    const kind = KINDS[c];
    const variants = terrainTextureVariants(kind, MAP);

    for (let v = 0; v < 4; v++) {
      const tex = variants[v] || terrainTexture(kind, MAP);
      const y = offsetY - v * (1.0 * scale);

      // Top face
      const geo = new THREE.PlaneGeometry(scale, scale);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + c * tileSpacing, y, 0);
      mesh.receiveShadow = true;
      scene.add(mesh);
      disposables.push(geo, mat);

      // Side face below (if kind has one)
      if (v === 0) {
        const sideGeo = new THREE.PlaneGeometry(scale, 0.5 * scale);
        const sideMat = new THREE.MeshLambertMaterial({ map: tex });
        const sideMesh = new THREE.Mesh(sideGeo, sideMat);
        sideMesh.position.set(offsetX + c * tileSpacing, y - 1.2 * scale, 0);
        sideMesh.receiveShadow = true;
        scene.add(sideMesh);
        disposables.push(sideGeo, sideMat);
      }
    }

    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(tileSpacing * 0.9, 0.5 * scale),
      new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true })
    );
    lbl.position.set(offsetX + c * tileSpacing, offsetY - 5.5 * scale, 0.01);
    scene.add(lbl);
    disposables.push(lbl.geometry, lbl.material);
  }

  // Props row at bottom
  const propRow = offsetY - 7.5 * scale;
  const propSpacing = tileSpacing * 0.8;
  const propOffsetX = -((PROPS.length - 1) * propSpacing) / 2;

  for (let i = 0; i < PROPS.length; i++) {
    const kind = PROPS[i];
    const tex = propTexture(kind);
    const geo = new THREE.PlaneGeometry(1.0 * scale, 1.5 * scale);
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(propOffsetX + i * propSpacing, propRow, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    disposables.push(geo, mat);

    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(propSpacing * 0.9, 0.5 * scale),
      new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true })
    );
    lbl.position.set(propOffsetX + i * propSpacing, propRow - 1.0 * scale, 0.01);
    scene.add(lbl);
    disposables.push(lbl.geometry, lbl.material);
  }

  const sun = new THREE.DirectionalLight(PALETTE['sun-noon'], 2.0);
  sun.position.set(3, 5, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(PALETTE['sky-noon'], 0.6));

  const cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
  cam.position.set(0, 25, 60);
  cam.lookAt(0, 25, 0);

  let t = 0;
  let acc = 0;
  function update(dt) {
    t += dt;
    acc += dt;
    if (acc >= 0.1) { updateAnimated(t); acc = 0; }
  }

  console.log('Scene created. Children:', scene.children.length, 'Camera at:', cam.position.toArray());
  
  return {
    scene,
    camera: cam,
    update,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}