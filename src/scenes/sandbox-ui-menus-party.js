// m-ui-menus-party — sandbox: shows party.js MenuHandle output, big and unlit (GDD §4, ART §9).

import { PALETTE } from '../art/palette.js';
import { open } from '../ui/menus/party.js';

const DISPLAY = 0.09;

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  const menu = open({ THREE, scene });
  disposables.push(menu);

  // key('confirm') picks Tomas (idx 1), key('down') moves to Heslop, key('confirm') swaps Tomas<->Heslop,
  // key('down') no-op at bottom — leaves Tomas first, Heslop second, cursor on Heslop (bottom).
  menu.key('confirm'); // pick idx 0 (Seryn)
  menu.key('down');    // cursor -> idx 1 (Tomas)
  menu.key('confirm'); // pick Tomas, swap Seryn<->Tomas -> Tomas first, Seryn second
  menu.key('down');    // cursor -> idx 2 (Heslop)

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