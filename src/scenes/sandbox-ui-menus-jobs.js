// m-ui-menus-jobs — sandbox: shows jobs.js output alone, big and lit (GDD §4/§9, ART §9).

import { PALETTE } from '../art/palette.js';
import { renderJobMenu } from '../ui/menus/jobs.js';
import { getState } from '../core/state.js';

const DISPLAY = 0.14;

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new T.Scene();
  scene.background = new T.Color(PALETTE.slate);
  const disposables = [];

  const unit = getState().party[0];
  const { tex, w, h } = renderJobMenu(T, unit);
  const dispW = w * DISPLAY;
  const dispH = h * DISPLAY;

  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthTest: false });
  const geo = new T.PlaneGeometry(dispW, dispH);
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(0, 0, 0);
  scene.add(mesh);
  disposables.push(mat, tex, geo);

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
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}