// m-ui-frames — sandbox: shows frame(g, x, y, w, h, title) output alone, big and lit (ART §9).

import * as THREE from 'three';
import { frame } from '../ui/frames.js';
import { PALETTE } from '../art/palette.js';

// Render the widget at 1x into a canvas, then show it at 6x so the pixel art is readable.
const DISPLAY = 0.09; // world units per rendered canvas pixel

function panelCanvas(w, h, title) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  frame(g, 0, 0, w, h, title);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return { tex: t, w: w * DISPLAY, h: h * DISPLAY };
}

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  const panels = [
    { w: 96, h: 64, title: 'PARTY', y: 6.0, x: -8.0 },
    { w: 96, h: 64, title: 'JOBS', y: 6.0, x: 2.0 },
    { w: 128, h: 48, title: 'SHOP', y: -1.0, x: -8.0 },
    { w: 48, h: 32, title: 'OK', y: -1.0, x: 2.0 },
    { w: 160, h: 96, title: 'DIALOGUE', y: -8.4, x: -8.0 },
    { w: 64, h: 32, title: '', y: -8.4, x: 4.0 },
  ];

  for (const p of panels) {
    const { tex, w, h } = panelCanvas(p.w, p.h, p.title);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
    const geo = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.x + w / 2, p.y + h / 2, 0);
    scene.add(mesh);
    disposables.push(mat, tex, geo);
  }

  const sun = new THREE.DirectionalLight('#fff2d0', 2.0);
  sun.position.set(4, 8, 6);
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#8aa8d8', 0.6));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, -1, 34);
  cam.lookAt(0, -1, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}