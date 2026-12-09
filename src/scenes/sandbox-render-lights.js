import * as THREE from 'three';
import { lightRig } from '../render/lights.js';
import { get } from '../data/maps/index.js';

const tileCentre = (heights, x, y) => new THREE.Vector3(x + 0.5, heights[y][x], y + 0.5);

function addMap(scene, mapId) {
  const map = get(mapId);
  if (!map) return;
  const { heights, w, h } = map;

  const groundGeo = new THREE.PlaneGeometry(w, h);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x6a7a4a });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((w - 1) / 2, 0, (h - 1) / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  const obstacles = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = map.tiles[y][x];
      if (t.blocked || t.h >= 2) {
        const geo = new THREE.BoxGeometry(0.8, t.h * 0.5, 0.8);
        const mat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a });
        const mesh = new THREE.Mesh(geo, mat);
        const c = tileCentre(heights, x, y);
        mesh.position.set(c.x, c.y + t.h * 0.25, c.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        obstacles.push(mesh);
      }
    }
  }

  const rig = lightRig(scene, mapId);
  return { rig, groundGeo, groundMat, obstacles };
}

export async function create(ctx) {
  const { renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0a14');

  const b1 = addMap(scene, 'b1');
  const b4 = addMap(scene, 'b4');

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  cam.position.set(6, 14, 20);
  cam.lookAt(6, 0, 10);

  return {
    scene,
    camera: cam,
    update(dt) {
      b1?.rig.update(dt);
      b4?.rig.update(dt);
    },
    dispose() {
      b1?.rig.dispose();
      b4?.rig.dispose();
      for (const s of [b1, b4]) {
        if (!s) continue;
        s.groundGeo.dispose();
        s.groundMat.dispose();
        s.obstacles.forEach((o) => { o.geometry.dispose(); o.material.dispose(); });
      }
    },
  };
}