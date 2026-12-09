import * as THREE from 'three';
import { terrainTexture, propTexture, updateAnimated } from '../art/textures.js';
import { PALETTE } from '../art/palette.js';

// Grid of terrain faces + prop billboards, lit by a directional sun + ambient,
// matching ARCHITECTURE line 462: "grass, dirt, stone textures with palette grades".
const KINDS = ['grass', 'dirt', 'stone', 'moss', 'sand', 'water', 'lava'];
const MAPS = ['b1', 'b2', 'b3'];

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
  const spacing = 1.0;
  const cols = KINDS.length;
  const rows = MAPS.length;
  const offsetX = -((cols - 1) * spacing) / 2;
  const offsetY = ((rows - 1) * spacing) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const kind = KINDS[c];
      const map = MAPS[r];
      const tex = terrainTexture(kind, map);
      const geo = new THREE.PlaneGeometry(0.8, 0.8);
      const mat = new THREE.MeshLambertMaterial({ map: tex });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + c * spacing, offsetY - r * spacing, 0);
      mesh.receiveShadow = true;
      scene.add(mesh);
      disposables.push(geo, mat);

      const lbl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.12),
        new THREE.MeshBasicMaterial({ map: labelTexture(`${kind}/${map}`), transparent: true })
      );
      lbl.position.set(offsetX + c * spacing, offsetY - r * spacing - 0.52, 0.01);
      scene.add(lbl);
      disposables.push(lbl.geometry, lbl.material);
    }
  }

  // Prop billboards along the bottom: tree, rock, torch, crate, fence.
  const propRow = -((rows - 1) * spacing) / 2 - 1.6;
  for (let i = 0; i < 5; i++) {
    const kind = ['tree', 'rock', 'torch', 'crate', 'fence'][i];
    const tex = propTexture(kind);
    const geo = new THREE.PlaneGeometry(0.6, 0.9);
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + (i - 2) * 1.2, propRow, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    disposables.push(geo, mat);

    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.12),
      new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true })
    );
    lbl.position.set(offsetX + (i - 2) * 1.2, propRow - 0.55, 0.01);
    scene.add(lbl);
    disposables.push(lbl.geometry, lbl.material);
  }

  const sun = new THREE.DirectionalLight(PALETTE['sun-noon'], 2.0);
  sun.position.set(3, 5, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(PALETTE['sky-noon'], 0.6));

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, -0.5, 10.5);
  cam.lookAt(0, -0.5, 0);

  let t = 0;
  let acc = 0;
  function update(dt) {
    t += dt;
    acc += dt;
    if (acc >= 0.1) { updateAnimated(t); acc = 0; }
  }

  return {
    scene,
    camera: cam,
    update,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}