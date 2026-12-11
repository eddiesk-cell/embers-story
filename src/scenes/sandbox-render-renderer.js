import * as THREE from 'three';
import { createRenderer, resize } from '../render/renderer.js';

export async function create(ctx) {
  const { renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2a');

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.5, 10),
    new THREE.MeshLambertMaterial({ color: '#5a4a2e' }),
  );
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  scene.add(floor);

  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshLambertMaterial({ color: '#d4a478' }),
  );
  cube.position.y = 1.5;
  cube.castShadow = true;
  cube.receiveShadow = true;
  scene.add(cube);

  const sun = new THREE.DirectionalLight('#fff2d0', 2.2);
  sun.position.set(4, 8, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  scene.add(new THREE.AmbientLight('#8aa8d8', 0.55));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(6, 6, 6);
  cam.lookAt(0, 0, 0);
  resize(renderer, cam);

  return {
    scene,
    camera: cam,
    update(dt) { cube.rotation.y += dt * 0.5; },
    dispose() {
      floor.geometry.dispose(); floor.material.dispose();
      cube.geometry.dispose(); cube.material.dispose();
    },
  };
}