import * as THREE from 'three';
import { lightRig } from '../render/lights.js';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2e');

  const b1 = get('b1');
  const b4 = get('b4');

  const g1 = new THREE.Group();
  scene.add(g1);
  const terrainB1 = buildTerrain(b1, g1);
  g1.position.set(-7, 0, -6);

  const g4 = new THREE.Group();
  scene.add(g4);
  const terrainB4 = buildTerrain(b4, g4);
  g4.position.set(6, 0, -7.5);

  const rigB1 = lightRig(scene, 'b1');
  const rigB4 = lightRig(scene, 'b4');

  scene.add(new THREE.AmbientLight('#ffffff', 1.5));

  const sun = new THREE.DirectionalLight('#ffe8c0', 1.5);
  sun.position.set(10, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshLambertMaterial({ color: '#2a2a3e' })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  scene.add(ground);

  const cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
  cam.position.set(0, 18, 25);
  cam.lookAt(0, 0, 0);

  return {
    scene,
    camera: cam,
    update(dt) {
      terrainB1.update(dt);
      terrainB4.update(dt);
      rigB1.update(dt);
      rigB4.update(dt);
    },
    dispose() {
      terrainB1.dispose();
      terrainB4.dispose();
      rigB1.dispose();
      rigB4.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
    },
  };
}