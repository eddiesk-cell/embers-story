import * as THREE from 'three';
import { clothesPart } from '../art/sprites/clothes.js';

const JOBS = ['ashblade', 'longshot', 'hearthkeeper', 'emberwright', 'silkcut'];
const DIRS = ['front', 'back'];
const SCALE = 4; // 4x scale for ~200 px figures

function texFrom(job, dir, slot, frame) {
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

function compositeTex(job, dir, slots) {
  const c = document.createElement('canvas');
  c.width = 32 * SCALE; c.height = 48 * SCALE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  for (const slot of slots) {
    const img = clothesPart(slot, job, dir, 0);
    const small = document.createElement('canvas');
    small.width = 32; small.height = 48;
    small.getContext('2d').putImageData(img, 0, 0);
    g.drawImage(small, 0, 0, c.width, c.height);
  }

  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const meshes = [];
  const spacingX = 6.0;
  const spacingY = 8.0;
  const offsetX = -((JOBS.length - 1) * spacingX) / 2;
  const offsetY = 12;

  // Row 1: body silhouette only (front)
  for (let i = 0; i < JOBS.length; i++) {
    const tex = texFrom(JOBS[i], 'front', 'body', 0);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(1.0 * SCALE, 1.5 * SCALE);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + i * spacingX, offsetY, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  }

  // Row 2: armor over body (front)
  for (let i = 0; i < JOBS.length; i++) {
    const tex = compositeTex(JOBS[i], 'front', ['body', 'armor']);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(1.0 * SCALE, 1.5 * SCALE);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + i * spacingX, offsetY - spacingY, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  }

  // Row 3: armor over body (back)
  for (let i = 0; i < JOBS.length; i++) {
    const tex = compositeTex(JOBS[i], 'back', ['body', 'armor']);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(1.0 * SCALE, 1.5 * SCALE);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + i * spacingX, offsetY - 2 * spacingY, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  }

  // Row 4: helm over body (front)
  for (let i = 0; i < JOBS.length; i++) {
    const tex = compositeTex(JOBS[i], 'front', ['body', 'helm']);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(1.0 * SCALE, 1.5 * SCALE);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + i * spacingX, offsetY - 3 * spacingY, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.4));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 28);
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