import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';

function labelTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.font = '14px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 16);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}

export async function create(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const keys = Object.keys(PALETTE);
  const cols = 10;
  const rows = Math.ceil(keys.length / cols);
  const swatchSize = 0.8;
  const spacing = 1.0;
  const offsetX = -((cols - 1) * spacing) / 2;
  const offsetY = ((rows - 1) * spacing) / 2;

  const disposables = [];

  for (let i = 0; i < keys.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const geo = new THREE.PlaneGeometry(swatchSize, swatchSize);
    const mat = new THREE.MeshBasicMaterial({ color: PALETTE[keys[i]] });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + col * spacing, offsetY - row * spacing, 0);
    scene.add(mesh);
    disposables.push(geo, mat);

    const tex = labelTexture(keys[i]);
    const lblGeo = new THREE.PlaneGeometry(0.95, 0.12);
    const lblMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const lbl = new THREE.Mesh(lblGeo, lblMat);
    lbl.position.set(offsetX + col * spacing, offsetY - row * spacing - 0.52, 0);
    scene.add(lbl);
    disposables.push(tex, lblGeo, lblMat);
  }

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 13);
  cam.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight('#ffffff', 1.0));

  return {
    scene,
    camera: cam,
    update(dt) {},
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}