// m-ui-menus-party — sandbox: shows party.js output alone, big and lit (GDD §4, ART §9).

import { PALETTE } from '../art/palette.js';
import { renderPartyMenu } from '../ui/menus/party.js';

const DISPLAY = 0.09;

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  // Render party menu at 2x, display at readable scale.
  const { tex, w, h } = renderPartyMenu(THREE);
  const dispW = w * DISPLAY;
  const dispH = h * DISPLAY;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const geo = new THREE.PlaneGeometry(dispW, dispH);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, 0);
  scene.add(mesh);
  disposables.push(mat, tex, geo);

  // OrthographicCamera for UI (ART §9: unlit, no perspective distortion).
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