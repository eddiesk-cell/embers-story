// m-ui-battlemenu — Move / Act / Wait / Status menu + target picking (GDD §11, §2, ART §9).
// createBattleMenu(layer) -> {show(b, unit), dispose()} plus key(name) for driving from tests/scene.
// Draws a pixel menu onto a canvas scaled 2x (ART §9) using frames.js; wires input.js.
import * as THREE from 'three';
import { frame } from './frames.js';
import { bindInput } from './input.js';
import { byJob } from '../data/abilities.js';
import { byKind } from '../data/items.js';
import { PALETTE } from '../art/palette.js';

const S = 2;
const ROW_H = 16;
const MAIN = ['Move', 'Act', 'Wait', 'Status'];

export function createBattleMenu(layer) {
  let b = null, unit = null, mode = 'main', cursor = 0, list = MAIN.slice();
  let input = null, tex = null, mesh = null, mat = null, geo = null;

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.pointerEvents = 'none';
  layer.appendChild(canvas);

  tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  geo = new THREE.PlaneGeometry(1, 1);
  mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;

  function items(u) {
    if (mode === 'act') {
      const ab = byJob(u.job || 'Ashblade').filter((a) => a.kind === 'Active');
      const it = byKind('consumable');
      return [...ab.map((a) => `${a.name} ${a.mp}MP`), ...it.map((i) => i.name)];
    }
    if (mode === 'status') {
      return [
        `HP ${u.hp ?? '?'}/${u.maxhp ?? '?'}`,
        `MP ${u.mp ?? '?'}/${u.maxmp ?? '?'}`,
        `Lv ${u.level ?? 1}`,
        `Facing ${u.facing ?? '-'}`,
      ];
    }
    return MAIN;
  }

  function redraw() {
    const w = 160, h = 24 + Math.max(1, list.length) * ROW_H;
    canvas.width = w * S; canvas.height = h * S;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    frame(g, 0, 0, w, h, unit ? unit.name || 'Unit' : '', 'panel');
    list.forEach((name, i) => {
      const y = (24 + i * ROW_H) * S;
      if (cursor === i) {
        g.fillStyle = PALETTE.paper;
        g.beginPath();
        g.moveTo(6 * S, y + 3 * S); g.lineTo(14 * S, y + 8 * S); g.lineTo(6 * S, y + 13 * S);
        g.closePath(); g.fill();
      }
      g.font = `${8 * S}px monospace`;
      g.fillStyle = PALETTE.paper;
      g.fillText(name, 20 * S, y + 12 * S);
    });
    tex.needsUpdate = true;
  }

  function setMode(m) {
    mode = m; cursor = 0;
    list = items(unit);
    if (input) input.setMode(m === 'target' ? 'facing' : 'cursor');
    redraw();
  }

  function key(name) {
    if (name === 'up') { cursor = (cursor - 1 + list.length) % list.length; redraw(); return; }
    if (name === 'down') { cursor = (cursor + 1) % list.length; redraw(); return; }
    if (name === 'cancel') { setMode('main'); return; }
    const choice = list[cursor];
    if (mode === 'main') {
      if (choice === 'Act') setMode('act');
      else if (choice === 'Status') setMode('status');
      else if (choice === 'Move') setMode('move');
      else if (choice === 'Wait') setMode('wait');
    }
  }

  return {
    show(bb, u) {
      b = bb; unit = u; mode = 'main'; cursor = 0;
      list = items(u);
      mesh.visible = true;
      redraw();
    },
    key,
    get mode() { return mode; },
    dispose() {
      if (input) input.dispose();
      tex.dispose(); mat.dispose(); geo.dispose();
      canvas.remove();
    },
  };
}