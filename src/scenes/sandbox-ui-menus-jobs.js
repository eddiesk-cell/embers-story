// m-ui-menus-jobs — sandbox: shows jobs.js MenuHandle output, big and lit (GDD §4/§9, ART §9).

import { PALETTE } from '../art/palette.js';
import { open } from '../ui/menus/jobs.js';

const DISPLAY = 0.25;

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  const menu = open({ THREE, scene });
  disposables.push(menu);

  // key('down') moves cursor to Longshot, key('confirm') switches Seryn to Longshot.
  menu.key('down');
  menu.key('confirm');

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
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}