// Sandbox for src/ui/input.js: a lit block grid, mouse picking and the battle cursor (ART §9).

import * as THREE from 'three';
import { bindInput, tileAt, makeCursor, HIGHLIGHT, DIRS } from '../ui/input.js';

function label(text, scale = 1) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.font = 'bold 18px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 16);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4 * scale, 0.6 * scale),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false }),
  );
  return { mesh: m, tex: t };
}

export async function create(ctx) {
  const { renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2a');

  const W = 6, H = 6;
  const disposables = [];
  const heights = [];

  // GDD §2 heights: 0.5 half-block steps, some rough rock.
  for (let x = 0; x < W; x++) {
    heights[x] = [];
    for (let y = 0; y < H; y++) {
      heights[x][y] = x >= 4 && y < 3 ? 1.0 : 0.5;
    }
  }

  const tileColor = (x, y) =>
    heights[x][y] > 0.5 ? '#5c5670' : (x + y) % 2 ? '#4a7a3a' : '#3a7a2e';

  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const h = heights[x][y];
      const geo = new THREE.BoxGeometry(1, h, 1);
      const mat = new THREE.MeshLambertMaterial({ color: tileColor(x, y) });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x - (W - 1) / 2, h / 2, y - (H - 1) / 2);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.tile = { x, y, h, terrain: heights[x][y] > 0.5 ? 'rock' : 'grass' };
      scene.add(m);
      disposables.push(geo, mat);
    }
  }

  const sun = new THREE.DirectionalLight('#fff2d0', 2.2);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#8aa8d8', 0.55));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(6, 7, 8);
  cam.lookAt(0, 0, 0);

  // ART §9 highlight quads: additive, alpha 0.35, pulsing ±10%, 1 px inside the tile.
  function highlight(kind, x, y) {
    const geo = new THREE.PlaneGeometry(0.9, 0.9);
    const mat = new THREE.MeshBasicMaterial({
      color: HIGHLIGHT[kind], transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x - (W - 1) / 2, heights[x][y] + 0.02, y - (H - 1) / 2);
    scene.add(m);
    disposables.push(geo, mat);
    return m;
  }

  const moveTile = highlight('move', 3, 3);
  const attackTile = highlight('attack', 4, 1);
  const healTile = highlight('heal', 1, 4);
  const pathTile = highlight('path', 2, 3);
  pathTile.material.opacity = 0.25;

  // ART §9 cursor sprite from input.js: 16x16 animated arrow, paper/ink/gold-light,
  // bobs 1 px over 400 ms.
  const ctex = makeCursor();
  const cursor = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 0.8),
    new THREE.MeshBasicMaterial({ map: ctex, transparent: true, depthTest: false }),
  );
  cursor.visible = false;
  scene.add(cursor);
  disposables.push(ctex, cursor.geometry, cursor.material);

  // The scene's render is `renderer.render(scene, camera)` only, so the readout is a
  // camera-attached HUD rather than a second scene.
  const overlay = new THREE.Group();
  overlay.position.set(0, 0.5, -2);
  cam.add(overlay);
  const readout = label('', 1.2);
  readout.mesh.position.set(0, 0.16, 0);
  overlay.add(readout.mesh);
  const facing = label('', 0.8);
  facing.mesh.position.set(0, 0.02, 0);
  overlay.add(facing.mesh);

  const setLabel = (l, text, scale) => {
    const next = label(text, scale);
    l.mesh.material.map = next.tex;
    l.mesh.material.needsUpdate = true;
    disposables.push(next.tex);
  };

  const input = bindInput(ctx.canvas, {
    tileAt: (x, y) => tileAt(x, y, { getScene: () => scene, getCamera: () => cam, height: 0.5 }),
    grid: { w: W, h: H },
  });

  window.__emberInput = input;

  let t = 0;
  let facingText = '-';
  input.on('move', (e) => {
    if (e.facing) { facingText = e.facing; return; }
    if (!e.tile) return;
    setLabel(readout, `tile ${e.tile.x},${e.tile.y} h${e.tile.h}`, 1.2);
  });
  input.on('confirm', () => setLabel(readout, 'confirm', 1.2));
  input.on('cancel', () => setLabel(readout, 'cancel', 1.2));
  input.on('rotate', (e) => setLabel(readout, `rotate ${e.dir > 0 ? '+1' : '-1'}`, 1.2));
  input.on('zoom', (e) => setLabel(readout, `zoom ${e.dir > 0 ? '+1' : '-1'}`, 1.2));
  setLabel(readout, 'arrows/wasd move the cursor', 1.2);
  setLabel(facing, 'facing -', 0.8);

  function update(dt) {
    t += dt;
    const pulse = 1 + Math.sin(t * 6) * 0.1;
    moveTile.material.opacity = 0.35 * pulse;
    attackTile.material.opacity = 0.35 * pulse;
    healTile.material.opacity = 0.35 * pulse;

    cursor.visible = input.cursor.visible;
    if (input.cursor.visible) {
      cursor.position.set(
        input.cursor.x - (W - 1) / 2,
        heights[input.cursor.x]?.[input.cursor.y] ?? 0.5,
        input.cursor.y - (H - 1) / 2,
      );
      cursor.position.y += 0.9 + Math.sin((t % 0.4) / 0.4 * Math.PI * 2) * 0.06;
    }

    setLabel(facing, `facing ${input.facing() ?? facingText}`, 0.8);
  }

  return {
    scene,
    camera: cam,
    update,
    dispose() {
      input.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}