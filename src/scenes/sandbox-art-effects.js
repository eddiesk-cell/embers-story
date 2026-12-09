import * as THREE from 'three';
import { effectTexture } from '../art/effects.js';
import { PALETTE } from '../art/palette.js';

const KINDS = ['sparks', 'fire', 'smoke', 'embers', 'ring', 'flash', 'bolt', 'shard'];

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
  const tileScale = 8.0;
  const tileSpacing = 1.5 * tileScale;
  const cols = Math.min(KINDS.length, 6);
  const rows = Math.ceil(KINDS.length / 6);
  const offsetX = -((cols - 1) * tileSpacing) / 2;
  const rowOffsetY = (rows - 1) * tileSpacing / 2;

  for (let i = 0; i < KINDS.length; i++) {
    const kind = KINDS[i];
    const tex = effectTexture(kind);
    const row = Math.floor(i / 6);
    const col = i % 6;

    // Effect texture on transparent plane (128px = 8x of 16px base)
    const geo = new THREE.PlaneGeometry(tileScale, tileScale);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + col * tileSpacing, rowOffsetY - row * tileSpacing, 0);
    scene.add(mesh);
    disposables.push(geo, mat);

    // Label below
    const lblGeo = new THREE.PlaneGeometry(tileSpacing * 0.8, 0.5 * tileScale);
    const lblMat = new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true });
    const lbl = new THREE.Mesh(lblGeo, lblMat);
    lbl.position.set(offsetX + col * tileSpacing, rowOffsetY - row * tileSpacing - 1.0 * tileScale, 0.01);
    scene.add(lbl);
    disposables.push(lblGeo, lblMat);
  }

  const cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
  cam.position.set(0, 0, 120);
  cam.lookAt(0, 0, 0);

  let t = 0;
  function update(dt) {
    t += dt;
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