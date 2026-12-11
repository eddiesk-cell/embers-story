import * as THREE from 'three';
import { bodyPart } from '../art/sprites/body.js';

const JOBS = ['ashblade', 'longshot', 'hearthkeeper', 'emberwright', 'silkcut'];
const DIRS = ['front', 'back'];
const SCALE = 4;

function texFrom(job, dir, frame) {
  const img = bodyPart(job, dir, frame);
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
  // 4x scale: each sprite is 128x192 px. In world units at 4x that's 3.2x4.8.
  // Spacing: 5 jobs * 2 dirs = 10 sprites in a grid, plus 4 idle frames below.
  const spriteW = 3.2, spriteH = 4.8;
  const spacingX = 4.0;
  const spacingY = 6.0;
  const offsetX = -((JOBS.length - 1) * spacingX) / 2;
  const offsetY = 4.0;

  // Grid: 5 jobs across, 2 rows (front, back)
  for (let i = 0; i < JOBS.length; i++) {
    for (let d = 0; d < DIRS.length; d++) {
      const tex = texFrom(JOBS[i], DIRS[d], 0);
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
      const geo = new THREE.PlaneGeometry(spriteW, spriteH);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + i * spacingX, offsetY - d * spacingY, 0);
      mesh.castShadow = true;
      scene.add(mesh);
      meshes.push({ mat, tex, geo });
    }
  }

  // Idle frames: one job's 4 frames in a row below the grid
  const idleY = offsetY - 2 * spacingY;
  for (let f = 0; f < 4; f++) {
    const tex = texFrom('ashblade', 'front', f);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(spriteW, spriteH);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + 0.5 + f * (spacingX * 0.7), idleY, 0);
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.4));

  // Camera far enough back to see all sprites at 4x
  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 32);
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