import * as THREE from 'three';
import { lightRig } from '../render/lights.js';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0a14');

  const map = get('b1');
  const terrain = buildTerrain(map, scene);
  const rig = lightRig(scene, 'b1');

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  cam.position.set(5, 8, 12);
  cam.lookAt(5, 0.5, 5);

  return {
    scene,
    camera: cam,
    update(dt) {
      terrain.update(dt);
      rig.update(dt);
    },
    dispose() {
      terrain.dispose();
      rig.dispose();
    },
  };
}