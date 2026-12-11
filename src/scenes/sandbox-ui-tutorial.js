// m-ui-tutorial — sandbox: shows the tutorial overlay alone, big and lit (GDD §11).

import * as THREE from 'three';
import { createTutorial } from '../ui/tutorial.js';
import { PALETTE } from '../art/palette.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);

  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  layer.style.width = '100%';
  layer.style.height = '100%';
  document.body.appendChild(layer);

  const tut = createTutorial(layer);
  tut.run(); // GDD §11: run the built-in T1..T9 steps.

  // Advance two steps so the step-tracking dots show partial progress.
  tut.check('T1');
  tut.check('T2');

  // GDD §11: dim everything outside the highlighted tile(s). Pass the tile the
  // current step points at as a screen-pixel rect.
  tut.highlight([{ x: window.innerWidth / 2 - 48, y: window.innerHeight / 2 - 24, w: 96, h: 48 }]);

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 3);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      tut.dispose();
      layer.remove();
    },
  };
}