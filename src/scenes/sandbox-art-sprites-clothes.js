import * as THREE from 'three';
import { clothesPart } from '../art/sprites/clothes.js';

const JOBS = ['ashblade', 'longshot', 'hearthkeeper', 'emberwright', 'silkcut'];
const DIRS = ['front', 'back'];
const SCALE = 4;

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

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const meshes = [];
  const spacingX = 4.6;
  const spacingY = 7.0;
  const offsetX = -((JOBS.length - 1) * spacingX) / 2;
  const offsetY = 3.5;

  // Row 1: body silhouette only
  for (let i = 0; i < JOBS.length; i++) {
    const tex = texFrom(JOBS[i], 'front', 'body', 0);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    const geo = new THREE.PlaneGeometry(1.0 * SCALE / 4 * 1.2, 1.5 * SCALE / 4 * 1.2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX + i * spacingX, offsetY, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  }

  // Row 2: armor over body
  for (let i = 0; i < JOBS.length; i++) {
    for (let d = 0; d < DIRS.length; d++) {
      // Composite body + armor
      const bodyImg = clothesPart('body', JOBS[i], DIRS[d], 0);
      const armorImg = clothesPart('armor', JOBS[i], DIRS[d], 0);
      const bodyCanvas = document.createElement('canvas');
      bodyCanvas.width = 32; bodyCanvas.height = 48;
      const bodyCtx = bodyCanvas.getContext('2d');
      bodyCtx.putImageData(bodyImg, 0, 0);
      const armorCanvas = document.createElement('canvas');
      armorCanvas.width = 32; armorCanvas.height = 48;
      const armorCtx = armorCanvas.getContext('2d');
      armorCtx.putImageData(armorImg, 0, 0);

      const c = document.createElement('canvas');
      c.width = 32 * SCALE; c.height = 48 * SCALE;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(bodyCanvas, 0, 0, c.width, c.height);
      g.drawImage(armorCanvas, 0, 0, c.width, c.height);

      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
      const geo = new THREE.PlaneGeometry(1.0 * SCALE / 4 * 1.2, 1.5 * SCALE / 4 * 1.2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + i * spacingX, offsetY - spacingY - d * spacingY, 0);
      mesh.castShadow = true;
      scene.add(mesh);
      meshes.push({ mat, tex, geo });
    }
  }

  // Row 3: helm over body
  for (let i = 0; i < JOBS.length; i++) {
    for (let d = 0; d < DIRS.length; d++) {
      const bodyImg = clothesPart('body', JOBS[i], DIRS[d], 0);
      const helmImg = clothesPart('helm', JOBS[i], DIRS[d], 0);
      const bodyCanvas = document.createElement('canvas');
      bodyCanvas.width = 32; bodyCanvas.height = 48;
      const bodyCtx = bodyCanvas.getContext('2d');
      bodyCtx.putImageData(bodyImg, 0, 0);
      const helmCanvas = document.createElement('canvas');
      helmCanvas.width = 32; helmCanvas.height = 48;
      const helmCtx = helmCanvas.getContext('2d');
      helmCtx.putImageData(helmImg, 0, 0);

      const c = document.createElement('canvas');
      c.width = 32 * SCALE; c.height = 48 * SCALE;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(bodyCanvas, 0, 0, c.width, c.height);
      g.drawImage(helmCanvas, 0, 0, c.width, c.height);

      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      mat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
      const geo = new THREE.PlaneGeometry(1.0 * SCALE / 4 * 1.2, 1.5 * SCALE / 4 * 1.2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + i * spacingX, offsetY - 2 * spacingY - d * spacingY, 0);
      mesh.castShadow = true;
      scene.add(mesh);
      meshes.push({ mat, tex, geo });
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