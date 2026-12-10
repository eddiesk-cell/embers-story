import * as THREE from 'three';
import { unitSprite, swapPalette } from '../art/sprites/index.js';

const JOBS = ['ashblade', 'longshot', 'hearthkeeper', 'emberwright', 'silkcut'];
const DIRS = ['front', 'back'];
const SCALE = 6.0; // 32*6 x 48*6 = 192x288

function texFrom(sheet, dir, frame = 0) {
  const c = document.createElement('canvas');
  c.width = 32 * SCALE;
  c.height = 48 * SCALE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(sheet.frames[dir][frame], 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

function addPlane(scene, meshes, tex, x, y) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  const geo = new THREE.PlaneGeometry(1.0 * SCALE, 1.5 * SCALE);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, 0);
  mesh.castShadow = true;
  scene.add(mesh);
  meshes.push({ mat, tex, geo });
}

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const meshes = [];
  const spacingX = 5.5;
  const spacingY = 8.5;
  const offsetX = -((JOBS.length - 1) * spacingX) / 2;

  // Row 1: five jobs front; Row 2: five jobs back; Row 3: enemy swap trio.
  for (let i = 0; i < JOBS.length; i++) {
    addPlane(scene, meshes, texFrom(unitSprite(JOBS[i]), 'front'), offsetX + i * spacingX, spacingY / 2);
    addPlane(scene, meshes, texFrom(unitSprite(JOBS[i]), 'back'), offsetX + i * spacingX, -spacingY / 2);
  }

  const swapEnemy = swapPalette(unitSprite('ashblade'), 'enemy');
  const swapEmber = swapPalette(unitSprite('ashblade'), 'boss-ember');
  const swapWater = swapPalette(unitSprite('ashblade'), 'boss-water');
  addPlane(scene, meshes, texFrom(swapEnemy, 'front', 0), -spacingX, -spacingY * 1.5);
  addPlane(scene, meshes, texFrom(swapEmber, 'front', 0), 0, -spacingY * 1.5);
  addPlane(scene, meshes, texFrom(swapWater, 'front', 0), spacingX, -spacingY * 1.5);

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.4));

  const cam = new THREE.PerspectiveCamera(45, 1280 / 720, 0.1, 100);
  cam.position.set(0, 0, 42);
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