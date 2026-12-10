// m-ui-menus-items — sandbox: shows items.js MenuHandle output, big and lit (GDD §7, ART §9).

import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';
import { open, DISPLAY } from '../ui/menus/items.js';
import { getState } from '../core/state.js';

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new T.Scene();
  scene.background = new T.Color(PALETTE.slate);
  const disposables = [];

  const state = getState();
  state.inventory.items.salve = 2;
  state.party[0].hp = 10;

  const menu = open({ THREE, scene });
  disposables.push(menu);

  menu.key('confirm');
  menu.key('confirm');

  const aspect = window.innerWidth / window.innerHeight;
  const cam = new T.OrthographicCamera(
    -window.innerWidth / 2, window.innerWidth / 2,
    window.innerHeight / 2, -window.innerHeight / 2,
    0.1, 100
  );
  cam.position.set(0, 0, 10);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() { disposables.forEach((d) => { if (d.dispose) d.dispose(); }); },
  };
}