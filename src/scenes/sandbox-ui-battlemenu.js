// m-ui-battlemenu — sandbox: shows the battle menu output alone, big and lit (GDD §11, ART §9).

import * as THREE from 'three';
import { createBattleMenu } from '../ui/battlemenu.js';
import { PALETTE } from '../art/palette.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);

  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  document.body.appendChild(layer);

  const menu = createBattleMenu(layer);
  const unit = { name: 'Seryn', job: 'Ashblade', hp: 20, maxhp: 20, mp: 10, maxmp: 10, level: 1, facing: 'S' };
  menu.show({ units: [unit] }, unit);
  menu.key('down');  // Move -> Act
  menu.key('confirm'); // open Act list

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 3);

  // "Big and lit": scale the canvas up so the pixel UI is readable.
  const canvas = layer.querySelector('canvas');
  canvas.style.width = '512px';
  canvas.style.height = 'auto';

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      menu.dispose();
      layer.remove();
    },
  };
}