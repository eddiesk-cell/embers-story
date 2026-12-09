import * as THREE from 'three';
import { lightRig } from '../render/lights.js';
import { PALETTE } from '../art/palette.js';

export async function create(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2a');

  const groundGeo = new THREE.PlaneGeometry(20, 20);
  const groundMat = new THREE.MeshStandardMaterial({ color: PALETTE['ground-noon'] });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const objects = [];
  for (let i = 0; i < 5; i++) {
    const geo = new THREE.BoxGeometry(1, 2, 1);
    const mat = new THREE.MeshStandardMaterial({ color: ['#4a7a3a', '#6e4a2f', '#5c5670', '#b8985c', '#2e7a6a'][i] });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((i - 2) * 2.5, 1, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    objects.push(mesh);
  }

  const rig = lightRig(scene, 'b4');

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 8, 14);
  cam.lookAt(0, 0, 0);

  return {
    scene,
    camera: cam,
    update(dt) {
      rig.update(dt);
    },
    dispose() {
      rig.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      objects.forEach((o) => { o.geometry.dispose(); o.material.dispose(); });
    },
  };
}