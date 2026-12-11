// m-ui-options — sandbox: shows the options panel alone, big and lit (AUDIO "Levels and Ducking").

import * as THREE from 'three';
import { openOptions } from '../ui/options.js';
import { PALETTE } from '../art/palette.js';

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);

  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  layer.style.width = '100%';
  layer.style.height = '100%';
  document.body.appendChild(layer);

  openOptions(layer).then((settings) => { window.__ember.settings = settings; });
  // SFX bumped +10% to prove slider editing; then TEXT SPEED selected with Normal in gold.
  for (let i = 0; i < 2; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  for (let i = 0; i < 3; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));

  scene.add(new THREE.AmbientLight('#ffffff', 0.6));
  const key = new THREE.DirectionalLight('#ffffff', 1.2);
  key.position.set(2, 4, 3);
  scene.add(key);

  const aspect = window.innerWidth / window.innerHeight;
  const viewSize = 8;
  const cam = new THREE.OrthographicCamera(
    -viewSize * aspect, viewSize * aspect,
    viewSize, -viewSize,
    0.1, 100
  );
  cam.position.set(0, 0, 10);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() { layer.remove(); },
  };
}