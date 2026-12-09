import * as THREE from 'three';
import { bodyPart } from '../art/sprites/body.js';

const JOBS = ['ashblade', 'longshot', 'warden', 'emberwright', 'silkcut'];
const DIRS = ['front', 'back', 'right', 'left'];

export async function create(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const meshes = [];
  const spacingX = 1.2;
  const spacingY = 1.8;
  const offsetX = -((JOBS.length - 1) * spacingX) / 2;
  const offsetY = ((DIRS.length - 1) * spacingY) / 2;

  for (let i = 0; i < JOBS.length; i++) {
    for (let d = 0; d < DIRS.length; d++) {
      const img = bodyPart(JOBS[i], DIRS[d], 0);
      const c = document.createElement('canvas');
      c.width = 32; c.height = 48;
      c.getContext('2d').putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      const mat = new THREE.MeshStandardMaterial({
        map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide,
      });
      mat.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5,
      });
      const geo = new THREE.PlaneGeometry(1.0, 1.5);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX + i * spacingX, offsetY - d * spacingY, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      meshes.push({ mesh, mat, tex, geo });
    }
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4); // light from top-left
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.4));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 12);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      meshes.forEach(({ mesh, mat, tex, geo }) => {
        mesh.geometry.dispose(); mat.dispose(); tex.dispose();
      });
    },
  };
}