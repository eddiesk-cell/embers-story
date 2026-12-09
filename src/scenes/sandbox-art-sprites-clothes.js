import * as THREE from 'three';
import { clothesPart } from '../art/sprites/clothes.js';

const JOBS = ['ashblade', 'longshot', 'hearthkeeper', 'emberwright', 'silkcut'];
const SLOTS = ['armor', 'helm'];
const DIRS = ['front', 'back'];
const SCALE = 4;

function texFrom(slot, job, dir, frame) {
  const img = clothesPart(slot, job, dir, frame);
  const c = document.createElement('canvas');
  c.width = 32 * SCALE; c.height = 48 * SCALE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const small = document.createElement('canvas');
  small.width = 32; small.height = 48;
  small.getContext('2d').putImageData(img, 0, 0);
  g.drawImage(small, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const meshes = [];
  const spacingX = 4.6;
  const spacingY = 7.0;

  for (let i = 0; i < JOBS.length; i++) {
    for (let s = 0; s < SLOTS.length; s++) {
      for (let d = 0; d < DIRS.length; d++) {
        const tex = texFrom(SLOTS[s], JOBS[i], DIRS[d], 0);
        const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
        mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
        const geo = new THREE.PlaneGeometry(1.0 * SCALE / 4 * 1.2, 1.5 * SCALE / 4 * 1.2);
        const mesh = new THREE.Mesh(geo, mat);
        const offsetX = -((JOBS.length - 1) * spacingX) / 2;
        const offsetY = 3.5;
        mesh.position.set(offsetX + i * spacingX, offsetY - d * spacingY, 0);
        mesh.castShadow = true;
        scene.add(mesh);
        meshes.push({ mat, tex, geo });
      }
    }
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.4));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 26);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      meshes.forEach(({ mat, tex, geo }) => { geo.dispose(); mat.dispose(); tex.dispose(); });
    },
  };
}