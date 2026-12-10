// m-ui-menus-items — sandbox: shows items.js MenuHandle output, big and lit (GDD §7, ART §9).

import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';
import { open } from '../ui/menus/items.js';

const DISPLAY = 0.25;

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new T.Scene();
  scene.background = new T.Color(PALETTE.slate);
  const disposables = [];

  const menu = open({ THREE, scene });
  disposables.push(menu);

  // key('down') moves cursor to Greater Salve, key('confirm') heals Seryn.
  menu.key('down');
  menu.key('confirm');

  const dispW = menu.mesh.geometry.parameters.width;
  const dispH = menu.mesh.geometry.parameters.height;

  const aspect = window.innerWidth / window.innerHeight;
  const viewSize = Math.max(dispH * 2, 8);
  const cam = new T.OrthographicCamera(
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
    dispose() { disposables.forEach((d) => { if (d.dispose) d.dispose(); }); },
  };
}