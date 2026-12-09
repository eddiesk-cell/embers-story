// m-ui-turnbar — sandbox: shows the CT turn-order strip (GDD §1, T6, ART §9).

import * as THREE from 'three';
import { createTurnBar } from '../ui/turnbar.js';
import { PALETTE } from '../art/palette.js';

const DISPLAY = 0.09; // world units per UI pixel

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  // Stub layer: a simple div for the turn bar DOM.
  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  document.body.appendChild(layer);

  const bar = createTurnBar(layer);

  // Sample units with different speeds and CT values.
  const units = [
    { hp: 10, speed: 30, ct: 0, side: 'player', y: 0, x: 0, id: 'seryn', name: 'Seryn' },
    { hp: 10, speed: 25, ct: 0, side: 'enemy', y: 1, x: 0, id: 'kestrel', name: 'Kestrel' },
    { hp: 10, speed: 20, ct: 0, side: 'player', y: 2, x: 0, id: 'marrow', name: 'Marrow' },
    { hp: 8, speed: 15, ct: 50, side: 'enemy', y: 3, x: 0, id: 'ash', name: 'Ash' },
    { hp: 0, speed: 40, ct: 0, side: 'player', y: 4, x: 0, id: 'vess', name: 'Vess' }, // dead
  ];

  bar.update(units);

  // OrthographicCamera for UI (unlit, no perspective distortion).
  const aspect = window.innerWidth / window.innerHeight;
  const viewSize = 10; // narrow view focused on the top strip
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
    dispose() {
      bar.dispose();
      document.body.removeChild(layer);
      disposables.forEach((d) => d.dispose());
    },
  };
}