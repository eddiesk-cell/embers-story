// m-ui-menus-equipment — sandbox: shows equipment.js MenuHandle output, big and unlit (GDD §7, ART §9).

import { PALETTE } from '../art/palette.js';
import { open } from '../ui/menus/equipment.js';
import { getState } from '../core/state.js';

const DISPLAY = 0.09;

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  const state = getState();
  state.inventory.items['iron-sword'] = 1;
  state.inventory.items['leather-jerkin'] = 1;

  const menu = open({ THREE, scene });
  disposables.push(menu);

  menu.key('confirm'); // open weapon slot panel
  menu.key('confirm'); // equip iron-sword to Seryn
  menu.key('down');    // move cursor to armor slot
  menu.key('confirm'); // open armor slot panel

  const dispW = menu.mesh.geometry.parameters.width;
  const dispH = menu.mesh.geometry.parameters.height;

  const aspect = window.innerWidth / window.innerHeight;
  const viewSize = Math.max(dispH * 2, 8);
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
      disposables.forEach((d) => { if (d.dispose) d.dispose(); });
    },
  };
}