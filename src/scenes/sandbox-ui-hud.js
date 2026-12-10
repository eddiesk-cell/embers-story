// m-ui-hud — sandbox: shows the in-battle HUD output alone, big and lit (ARCHITECTURE §src/ui/hud.js).

import * as THREE from 'three';
import { createHud } from '../ui/hud.js';
import { PALETTE } from '../art/palette.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  document.body.appendChild(layer);

  const hud = createHud(layer);

  // Sample battle state: B1 party + enemies (units.js shapes).
  const b = {
    mapId: 'b1', mapSize: 12, phase: 'playing',
    units: [
      { id: 'seryn', name: 'Seryn', job: 'Ashblade', team: 'player', x: 1, y: 6, hp: 20, maxHp: 62, mp: 8, maxMp: 12 },
      { id: 'tomas', name: 'Tomas', job: 'Ashblade', team: 'player', x: 1, y: 7, hp: 62, maxHp: 62, mp: 12, maxMp: 12 },
      { id: 'heslop', name: 'Heslop', job: 'Emberwright', team: 'player', x: 0, y: 6, hp: 10, maxHp: 44, mp: 20, maxMp: 44 },
      { id: 'e1', name: 'Soldier', job: 'Enemy', team: 'enemy', x: 8, y: 4, hp: 20, maxHp: 24, mp: 4, maxMp: 4 },
      { id: 'e2', name: 'Soldier', job: 'Enemy', team: 'enemy', x: 9, y: 6, hp: 6, maxHp: 24, mp: 0, maxMp: 4 },
    ],
  };
  hud.update(b);

  // Show the HUD big: scale the HUD's own canvas up so pixels stay crisp.
  const cv = layer.querySelector('canvas');
  if (cv) { cv.style.width = '384px'; cv.style.height = 'auto'; }

  window.__ember.ready = true;

  return {
    scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10),
    update() {},
    dispose() { hud.dispose(); layer.remove(); disposables.forEach((d) => d.dispose()); },
  };
}