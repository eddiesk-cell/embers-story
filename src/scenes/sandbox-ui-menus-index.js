// m-ui-menus-index — sandbox: openMenu router + shared list navigation, big and lit (ART §9).

import { PALETTE } from '../art/palette.js';
import { openMenu } from '../ui/menus/index.js';
import { bindInput } from '../ui/input.js';
import { getState } from '../core/state.js';

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);

  // 'facing' mode: arrows fire move with facing N/S/W/E (GDD §2), which the router maps to menu keys.
  const input = bindInput(ctx.canvas);
  input.setMode('facing');

  const menu = openMenu('party', { scene, input });
  const press = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  press('ArrowDown');
  press('ArrowUp');
  press('Enter');
  press('Escape'); // close at top level -> router disposes the menu

  window.__ember.marks = getState().marks;

  // Pixel-exact camera: one canvas pixel is exactly one screen pixel.
  const cam = new THREE.OrthographicCamera(
    -window.innerWidth / 2, window.innerWidth / 2,
    window.innerHeight / 2, -window.innerHeight / 2,
    0.1, 100
  );
  cam.position.set(0, 0, 10);
  cam.lookAt(0, 0, 0);
  menu.mesh.scale.setScalar(1 / 0.09);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() { menu.dispose(); input.dispose(); },
  };
}