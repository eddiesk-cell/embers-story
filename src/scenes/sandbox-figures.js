// p7-figure-kit: ?scene=sandbox-figures&who=ashblade shows the figure from 5 angles.
import * as THREE from 'three';
import { buildFigure } from '../render/figures/index.js';

export async function create(ctx) {
  const who = new URLSearchParams(window.location.search).get('who') || 'ashblade';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a0b0c8');

  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(10, 10)), track(new THREE.MeshStandardMaterial({ color: '#8aa858', roughness: 1 })));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const key = new THREE.DirectionalLight('#ffffff', 2.5);
  key.position.set(-4, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  scene.add(key);

  const fill = new THREE.DirectionalLight('#e0e8ff', 1.5);
  fill.position.set(5, 4, 3);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#cfd6ff', 1.0);
  rim.position.set(3, 3, -5);
  scene.add(rim);

  scene.add(new THREE.AmbientLight('#e8e0d8', 1.2));

  const fig = buildFigure(who, { team: 'player' });
  fig.group.castShadow = true;
  scene.add(fig.group);

  const cam = new THREE.PerspectiveCamera(35, 1280 / 720, 0.1, 100);
  const views = [
    { x: 0, y: 1.2, z: 3.5, lookAt: [0, 0.7, 0] },
    { x: 2.5, y: 1.0, z: 2.5, lookAt: [0, 0.7, 0] },
    { x: 3.0, y: 0.9, z: 0.5, lookAt: [0, 0.7, 0] },
    { x: 0, y: 1.1, z: -3.5, lookAt: [0, 0.7, 0] },
    { x: -2.5, y: 1.0, z: -2.0, lookAt: [0, 0.7, 0] },
  ];
  let viewIdx = 0;
  cam.position.set(views[0].x, views[0].y, views[0].z);
  cam.lookAt(...views[0].lookAt);

  let turnTimer = 0;
  window.__dbg = {
    fig, cam, scene,
    probe: () => {
      const cv = document.querySelector('canvas');
      const gl = cv.getContext('webgl2') || cv.getContext('webgl');
      const read = (x, y) => { const p = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return [...p]; };
      return { center: read(cv.width >> 1, cv.height >> 1), corner: read(2, 2) };
    },
    cycleView: () => {
      viewIdx = (viewIdx + 1) % views.length;
      cam.position.set(views[viewIdx].x, views[viewIdx].y, views[viewIdx].z);
      cam.lookAt(...views[viewIdx].lookAt);
    },
  };
  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update(dt) {
      fig.update(dt);
      turnTimer += dt;
      if (turnTimer > 3) {
        turnTimer = 0;
        fig.group.rotation.y += 0.05;
      }
    },
    dispose() { disposables.forEach((d) => d.dispose && d.dispose()); fig.dispose(); },
  };
}