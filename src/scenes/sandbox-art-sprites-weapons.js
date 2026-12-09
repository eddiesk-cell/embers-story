import * as THREE from 'three';
import { weaponPart } from '../art/sprites/weapons.js';

const KINDS = ['sword', 'axe', 'knife', 'bow', 'crossbow', 'staff', 'rod', 'shield'];
const DIRS = ['front', 'back'];
const SCALE = 8;

function texFrom(kind, dir, frame) {
  const img = weaponPart(kind, dir, frame);
  const small = document.createElement('canvas');
  small.width = 32; small.height = 48;
  small.getContext('2d').putImageData(img, 0, 0);
  const c = document.createElement('canvas');
  c.width = 32 * SCALE; c.height = 48 * SCALE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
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
  const spacingX = 4.2;
  const spacingY = 6.5;
  const offsetX = -((KINDS.length - 1) * spacingX) / 2;

  for (let i = 0; i < KINDS.length; i++) {
    for (let d = 0; d < DIRS.length; d++) {
      const tex = texFrom(KINDS[i], DIRS[d], 0);
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      const geo = new THREE.PlaneGeometry(32 / 48 * 4.8, 4.8);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + i * spacingX, 3.25 - d * spacingY, 0);
      scene.add(mesh);
      meshes.push({ mat, tex, geo });
    }
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-3, 6, 4);
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#c0c0d0', 0.5));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 24);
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