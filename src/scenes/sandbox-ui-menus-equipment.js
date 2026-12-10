// m-ui-menus-equipment — sandbox: shows equipment.js output alone, big and lit (GDD §7, ART §9).

import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';
import { renderEquipmentMenu } from '../ui/menus/equipment.js';
import { getState } from '../core/state.js';

const DISPLAY = 0.15;

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new T.Scene();
  scene.background = new T.Color(PALETTE.slate);
  const disposables = [];

  const state = getState();
  const unit = state.party[0];
  const { canvas, w, h } = renderEquipmentMenu(unit);
  const dispW = w * DISPLAY;
  const dispH = h * DISPLAY;

  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, side: T.DoubleSide, depthTest: false });
  const tex = mat.map;
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = tex.minFilter = T.NearestFilter;
  const geo = new T.PlaneGeometry(dispW, dispH);
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(0, 0, 0);
  scene.add(mesh);
  disposables.push(mat, tex, geo);

  const aspect = window.innerWidth / window.innerHeight;
  const viewSize = Math.max(dispH * 1.2, 8);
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