// p7-figure-kit: ?scene=sandbox-figures&who=ashblade shows the figure from 5 angles.
import * as THREE from 'three';
import { buildFigure } from '../render/figures/index.js';

export async function create(ctx) {
  const who = new URLSearchParams(window.location.search).get('who') || 'ashblade';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a0b0c8');

  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(20, 10)), track(new THREE.MeshStandardMaterial({ color: '#8aa858', roughness: 1 })));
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
  fig.group.position.x = -1.6;
  scene.add(fig.group);

  const views = [
    { x: -1.6, y: 1.2, z: 3.5, ry: 0, turn: false },
    { x: -0.8, y: 1.0, z: 3.0, ry: -0.785, turn: false },
    { x: 0, y: 0.9, z: 2.5, ry: -1.571, turn: false },
    { x: 0.8, y: 1.1, z: 2.0, ry: 3.142, turn: false },
    { x: 1.6, y: 1.2, z: 3.5, ry: 0, turn: true },
  ];

  const copies = [];
  for (let i = 1; i < views.length; i++) {
    const copy = fig.group.clone();
    copy.position.x = views[i].x;
    copy.rotation.y = views[i].ry;
    scene.add(copy);
    copies.push(copy);
  }

  const cam = new THREE.PerspectiveCamera(35, 1280 / 720, 0.1, 100);
  cam.position.set(0, 1.2, 5);
  cam.lookAt(0, 0.7, 0);

  let turnTimer = 0;
  window.__dbg = {
    fig, cam, scene, copies,
    probe: () => {
      const cv = document.querySelector('canvas');
      const gl = cv.getContext('webgl2') || cv.getContext('webgl');
      const read = (x, y) => { const p = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return [...p]; };
      return { center: read(cv.width >> 1, cv.height >> 1), corner: read(2, 2) };
    },
  };
  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update(dt) {
      fig.update(dt);
      turnTimer += dt;
      if (turnTimer > 0.05) {
        turnTimer = 0;
        const t = Date.now() * 0.001;
        copies[3].rotation.y = views[4].ry + Math.sin(t) * 0.5;
      }
    },
    dispose() { disposables.forEach((d) => d.dispose && d.dispose()); fig.dispose(); },
  };
}