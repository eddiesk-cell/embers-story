// m-ui-hud — sandbox: shows the in-battle HUD output alone, big and lit (ARCHITECTURE §src/ui/hud.js).

import * as THREE from 'three';
import { createHud } from '../ui/hud.js';
import { PALETTE } from '../art/palette.js';
import { fromMember, fromEnemy } from '../battle/units.js';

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

  // Build units from data shapes per the spec.
  const seryn = fromMember({ id: 'seryn', name: 'Seryn', job: 'ashblade', hp: 40, mp: 12, stats: { HP: 62, MP: 12 } }, 1, 6);
  seryn.level = 1;
  const tomas = fromMember({ id: 'tomas', name: 'Tomas', job: 'ashblade', hp: 62, mp: 12, stats: { HP: 62, MP: 12 } }, 1, 7);
  tomas.level = 1;
  const heslop = fromMember({ id: 'heslop', name: 'Heslop', job: 'emberwright', hp: 10, mp: 20, stats: { HP: 44, MP: 44 } }, 0, 6);
  heslop.level = 1;

  const e1 = fromEnemy('compact-soldier', 1, 8, 4);
  const e2 = fromEnemy('compact-soldier', 1, 9, 6);
  const e3 = fromEnemy('compact-soldier', 1, 7, 9);

  const b = {
    mapId: 'b1', mapSize: 12, phase: 'playing',
    active: seryn,
    units: [seryn, tomas, heslop, e1, e2, e3],
  };

  hud.update(b);

  window.__ember.ready = true;

  return {
    scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10),
    update() {},
    dispose() { hud.dispose(); layer.remove(); disposables.forEach((d) => d.dispose()); },
  };
}