// p7-figure-kit: ?scene=sandbox-figures&who=ashblade shows the figure.
import * as THREE from 'three';
import { buildFigure } from '../render/figures/index.js';

export async function create(ctx) {
  const who = new URLSearchParams(window.location.search).get('who') || 'ashblade';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(10, 10)), track(new THREE.MeshStandardMaterial({ color: '#4a5f3a', roughness: 1 })));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-5, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#c0c0d0', 0.8));
  const rim = new THREE.DirectionalLight('#cfd6ff', 0.8);
  rim.position.set(4, 3, -5);
  scene.add(rim);

  const fig = buildFigure(who, { team: 'player' });
  fig.group.castShadow = true;
  scene.add(fig.group);

  const cam = new THREE.PerspectiveCamera(45, 1280 / 720, 0.1, 100);
  cam.position.set(0, 1.2, 3.5);
  cam.lookAt(0, 0.7, 0);

  window.__dbg = { fig, cam, scene, probe: () => {
    const cv = document.querySelector('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    const read = (x, y) => { const p = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return [...p]; };
    return { center: read(cv.width >> 1, cv.height >> 1), corner: read(2, 2) };
  } };
  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update(dt) { fig.update(dt); },
    dispose() { disposables.forEach((d) => d.dispose && d.dispose()); fig.dispose(); },
  };
}
