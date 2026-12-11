import { portrait } from '../art/portraits.js';
import { PALETTE } from '../art/palette.js';

// Two screenshots: one per character, each a 3x2 grid of the 6 expressions.
// ?char=<index> picks which character's grid to render; camera centres on it.
const CAST = ['seryn', 'kestrel'];
const EXPR = ['neutral', 'smile', 'angry', 'sad', 'hurt', 'surprise'];
const CELL = 256; // 64 px portrait at 4x (ART §5)
const COLS = 3, ROWS = 2;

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
  const { THREE, params } = ctx;
  const ci = Math.min(CAST.length - 1, Math.max(0, parseInt(params.get('char') || '0', 10)));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const pad = 8;
  const gw = COLS * CELL + (COLS + 1) * pad;
  const gh = ROWS * CELL + (ROWS + 1) * pad;

  const tex = [];
  const planes = [];
  EXPR.forEach((ex, i) => {
    const cv = document.createElement('canvas');
    cv.width = CELL; cv.height = CELL;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    frame(g);
    g.drawImage(portrait(CAST[ci], ex).image, 0, 0, CELL, CELL);
    const t = new THREE.CanvasTexture(cv);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    tex.push(t);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CELL, CELL), new THREE.MeshBasicMaterial({ map: t }));
    mesh.position.set(
      ((i % COLS) - (COLS - 1) / 2) * (CELL + pad),
      ((ROWS - 1) / 2 - Math.floor(i / COLS)) * (CELL + pad), 0,
    );
    scene.add(mesh);
    planes.push(mesh);
  });

  // Aspect-keeping orthographic frustum: halfH from the grid height, halfW from
  // the screen aspect, so cells stay square on any screen.
  const aspect = window.innerWidth / window.innerHeight;
  const halfH = (gh + pad) / 2;
  const halfW = halfH * aspect;
  const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 100);
  cam.position.set(0, 0, 50);
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();
  cam.aspect = 1; // keep main.js resize() harmless on an ortho camera

  window.__ember.probe = { scene, cam, planes, gw, gh, zoom: cam.zoom, char: CAST[ci], charIndex: ci };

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