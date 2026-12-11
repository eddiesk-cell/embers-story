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

  const pitch = 37 * Math.PI / 180, angle = Math.PI / 4;
  const cx = (w - 1) / 2, cy = 0, cz = (h - 1) / 2;
  const dist = Math.max(w, h) * 1.35;
  const hd = dist * Math.cos(pitch);
  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  cam.position.set(cx + hd * Math.cos(angle), dist * Math.sin(pitch), cz + hd * Math.sin(angle));
  cam.lookAt(cx, cy, cz);
  cam.updateProjectionMatrix();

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