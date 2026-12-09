import { portrait } from '../art/portraits.js';
import { PALETTE } from '../art/palette.js';

const CAST = ['seryn', 'kestrel'];
const EXPR = ['neutral', 'smile', 'angry', 'sad', 'hurt', 'surprise'];
const CELL = 256; // 64 px portrait at 4x (ART §5)

function frame(g) {
  // ART §5 dialogue frame: slate -> ink background gradient, 2 px ink border, 1 px gold inner line.
  const grad = g.createLinearGradient(0, 0, 0, CELL);
  grad.addColorStop(0, PALETTE.slate);
  grad.addColorStop(1, PALETTE.ink);
  g.fillStyle = grad;
  g.fillRect(0, 0, CELL, CELL);
  g.fillStyle = PALETTE.ink;
  g.fillRect(0, 0, CELL, 2); g.fillRect(0, CELL - 2, CELL, 2);
  g.fillRect(0, 0, 2, CELL); g.fillRect(CELL - 2, 0, 2, CELL);
  g.fillStyle = PALETTE.gold;
  g.fillRect(2, 2, CELL - 4, 1); g.fillRect(2, CELL - 3, CELL - 4, 1);
  g.fillRect(2, 2, 1, CELL - 4); g.fillRect(CELL - 3, 2, 1, CELL - 4);
}

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  // Two characters x 6 expressions: one column per character, expressions down the column.
  // Work in world units: 1 world unit = 1 px, so each plane is CELL wide and the
  // orthographic frustum matches the grid size exactly (no aspect letterboxing).
  const pad = 8;
  const cols = CAST.length, rows = EXPR.length;
  const gw = cols * CELL + (cols + 1) * pad;
  const gh = rows * CELL + (rows + 1) * pad;

  const tex = [];
  const planes = [];
  CAST.forEach((id, c) => {
    EXPR.forEach((ex, r) => {
      const cv = document.createElement('canvas');
      cv.width = CELL; cv.height = CELL;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      frame(g);
      g.drawImage(portrait(id, ex).image, 0, 0, CELL, CELL);
      const t = new THREE.CanvasTexture(cv);
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.colorSpace = THREE.SRGBColorSpace;
      tex.push(t);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CELL, CELL), new THREE.MeshBasicMaterial({ map: t }));
      mesh.position.set((c - (cols - 1) / 2) * (CELL + pad), ((rows - 1) / 2 - r) * (CELL + pad), 0);
      scene.add(mesh);
      planes.push(mesh);
    });
  });

  // Orthographic camera sized exactly to the grid.
  const aspect = window.innerWidth / window.innerHeight;
  const halfW = (gw + pad) / 2, halfH = (gh + pad) / 2;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 100);
  cam.position.set(0, 0, 50);
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();
  // main.js resize() sets camera.aspect = NaN on an orthographic camera, which
  // blanks the projection matrix. Keep aspect defined so resize stays harmless.
  cam.aspect = 1;
  cam.updateProjectionMatrix();
  window.__ember.probe = { scene, cam, planes, gw, gh, zoom: cam.zoom };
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