import * as THREE from 'three';
import { lightRig } from '../render/lights.js';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';
import { battleCamera } from '../render/camera.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2e');

  const mapId = ctx.params.get('map') || 'b1';
  const map = get(mapId);

  const w = map.w, h = map.h;
  const terrain = buildTerrain(map, scene);
  const rig = lightRig(scene, mapId);

  const bc = battleCamera(scene);
  const cx = (w - 1) / 2, cy = 0, cz = (h - 1) / 2;
  bc.frame({ x: cx, y: cy, z: cz });

  const realCam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
  realCam.position.set(bc.camera.position.x, bc.camera.position.y, bc.camera.position.z);
  realCam.lookAt(cx, cy, cz);

  return {
    scene,
    camera: realCam,
    update(dt) {
      terrain.update(dt);
      rig.update(dt);
      bc.update(dt);
      realCam.position.set(bc.camera.position.x, bc.camera.position.y, bc.camera.position.z);
      realCam.lookAt(cx, cy, cz);
      realCam.aspect = window.innerWidth / window.innerHeight;
      realCam.updateProjectionMatrix();
    },
    dispose() {
      terrain.dispose();
      rig.dispose();
      bc.dispose();
    },
  };
}