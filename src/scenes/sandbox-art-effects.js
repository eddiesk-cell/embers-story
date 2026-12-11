import * as THREE from 'three';
import { effectTexture } from '../art/effects.js';
import { PALETTE } from '../art/palette.js';

const KINDS = ['sparks', 'fire', 'smoke', 'embers', 'ring', 'flash', 'bolt', 'shard', 'dust', 'bubble'];

function labelTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = PALETTE.white;
  g.font = '28px monospace';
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
  const tileSize = 128;
  const spacing = 150;
  const cols = Math.min(KINDS.length, 6);
  const rows = Math.ceil(KINDS.length / 6);
  const width = 1280;
  const height = 720;

  // Orthographic camera in pixel space (origin top-left, y increases downward)
  const cam = new THREE.OrthographicCamera(0, width, 0, -height, 0.1, 1000);
  cam.position.set(0, 0, 500);

  for (let i = 0; i < KINDS.length; i++) {
    const kind = KINDS[i];
    const tex = effectTexture(kind);
    const row = Math.floor(i / 6);
    const col = i % 6;
    const x = 64 + col * spacing;
    const y = 64 - row * spacing;

    // Effect texture plane (128x128 px)
    const geo = new THREE.PlaneGeometry(tileSize, tileSize);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x + tileSize / 2, y - tileSize / 2, 0);
    scene.add(mesh);
    disposables.push(geo, mat);

    // Label below (2x scale)
    const lblGeo = new THREE.PlaneGeometry(100, 20);
    const lblMat = new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true });
    const lbl = new THREE.Mesh(lblGeo, lblMat);
    lbl.position.set(x + tileSize / 2, y - tileSize / 2 - 30, 0.01);
    scene.add(lbl);
    disposables.push(lblGeo, lblMat);
  }

  function update(dt) {}

  return {
    scene,
    camera: cam,
    update,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}