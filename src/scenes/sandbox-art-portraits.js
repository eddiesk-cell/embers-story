import { portrait } from '../art/portraits.js';

const CAST = ['seryn', 'kestrel', 'marrow', 'ash', 'vess', 'wren'];
const EXPR = ['neutral', 'angry', 'sad', 'hurt', 'surprise'];

export async function create(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const tex = [];
  const planes = [];
  CAST.forEach((id, row) => {
    EXPR.forEach((ex, col) => {
      const t = portrait(id, ex);
      tex.push(t);
      const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
      const geo = new THREE.PlaneGeometry(1, 1);
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(col - 2.5, 2.5 - row, 0);
      scene.add(mesh);
      planes.push(mesh);
    });
  });

  const cam = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 9);
  cam.lookAt(0, 0, 0);

  window.__ember.sandbox = { cast: CAST, expr: EXPR };

  return {
    scene,
    camera: cam,
    update() {},
    dispose() {
      tex.forEach((t) => t.dispose());
      planes.forEach((p) => { p.geometry.dispose(); p.material.dispose(); });
    },
  };
}