import * as THREE from 'three';
import { PALETTE, grade } from '../art/palette.js';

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

  for (let i = 0; i < keys.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const geo = new THREE.PlaneGeometry(swatchSize, swatchSize);
    const mat = new THREE.MeshBasicMaterial({ color: PALETTE[keys[i]] });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + col * spacing, offsetY - row * spacing, 0);
    scene.add(mesh);
  }

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 12);
  cam.lookAt(0, 0, 0);

  const amb = new THREE.AmbientLight('#ffffff', 1.0);
  scene.add(amb);

  return {
    scene,
    camera: cam,
    update(dt) {},
    dispose() {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    },
  };
}