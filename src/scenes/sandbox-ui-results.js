// m-ui-results sandbox: shows victory results screen with EXP/JP distribution.
import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';
import { showResults } from '../ui/results.js';
import { fromMember } from '../battle/units.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  layer.style.width = '100%';
  layer.style.height = '100%';
  document.body.appendChild(layer);

  const seryn = fromMember({ id: 'seryn', name: 'Seryn', job: 'ashblade', hp: 38, mp: 8, stats: { HP: 42, MP: 12 } }, 1, 6);
  seryn.level = 1; seryn.exp = 0; seryn.jp = {};
  const tomas = fromMember({ id: 'tomas', name: 'Tomas', job: 'ashblade', hp: 50, mp: 12, stats: { HP: 62, MP: 12 } }, 1, 7);
  tomas.level = 1; tomas.exp = 0; tomas.jp = {};
  const heslop = fromMember({ id: 'heslop', name: 'Mother Heslop', job: 'emberwright', hp: 10, mp: 20, stats: { HP: 44, MP: 44 } }, 0, 6);
  heslop.level = 1; heslop.exp = 0; heslop.jp = {};

  const b = {
    phase: 'victory',
    mapId: 'b1',
    map: { reward: { marks: 300, exp: 120, jp: 60 } },
    units: [seryn, tomas, heslop],
  };

  showResults(b, layer);

  window.__ember.ready = true;

  return {
    scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10),
    update() {},
    dispose() { layer.remove(); disposables.forEach((d) => d.dispose()); },
  };
}