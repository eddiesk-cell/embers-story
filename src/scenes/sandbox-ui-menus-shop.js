// m-ui-menus-shop — sandbox: shows shop.js MenuHandle output, big and lit (GDD §10, ART §9).

import { PALETTE } from '../art/palette.js';
import { open } from '../ui/menus/shop.js';
import { getState } from '../core/state.js';

const DISPLAY = 0.25;

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);

  const state = getState();
  // Prove buy/sell writes state: unlock stage 1 and give the party a Salve to sell.
  state.progress.stage = 1;
  state.inventory.items['salve'] = 1;

  const menu = open({ THREE, scene });

  // Buy: confirm the first stock item (Iron Sword, 240 of 500 marks).
  menu.key('confirm');
  // Switch to Sell tab and confirm the owned Salve (sells for 30).
  menu.key('right');
  menu.key('confirm');
  // Switch back to Buy to show the Buy list's top row and purse.
  menu.key('left');

  window.__ember.marks = state.marks;
  window.__ember.salve = state.inventory.items['salve'] || 0;

  // Pixel-exact camera: one canvas pixel is exactly one screen pixel.
  const cam = new THREE.OrthographicCamera(
    -window.innerWidth / 2, window.innerWidth / 2,
    window.innerHeight / 2, -window.innerHeight / 2,
    0.1, 100
  );
  cam.position.set(0, 0, 10);
  cam.lookAt(0, 0, 0);
  menu.mesh.scale.setScalar(1 / DISPLAY);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() { menu.dispose(); },
  };
}