// m-ui-battlemenu — sandbox: shows the battle menu output alone (GDD §11, ART §9).

import * as THREE from 'three';
import { createBattleMenu } from '../ui/battlemenu.js';
import { getState } from '../core/state.js';
import { fromMember, fromEnemy } from '../battle/units.js';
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

  const menu = createBattleMenu(layer);

  const state = getState();
  state.party[0].abilities.learned = ['cleave-ashblade', 'ember-cleave-ashblade'];
  state.party[0].mp = 8;
  state.inventory.items['salve'] = 2;

  const seryn = fromMember(state.party[0], 3, 3);
  seryn.mp = 8;
  const enemy = fromEnemy('compact-soldier', 1, 4, 3);
  enemy.id = 'compact-soldier-0';
  const b = { units: [seryn, enemy] };

  const p = menu.show(b, seryn);
  menu.key('down');   // Move -> Act
  menu.key('confirm'); // open Act

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 3);

  let pressed = false, elapsed = 0;

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update(dt) {
      elapsed += dt;
      if (!pressed && elapsed >= 3) {
        pressed = true;
        menu.key('confirm'); // Attack
        menu.key('confirm'); // target
        p.then((a) => { window.__ember.action = { kind: a.kind, target: a.target && a.target.id }; });
      }
    },
    dispose() {
      menu.dispose();
      layer.remove();
    },
  };
}