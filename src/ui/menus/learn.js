// m-ui-menus-learn — spend job JP on abilities (GDD §5/§9).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { ABILITIES } from '../../data/abilities.js';
import { getState } from '../../core/state.js';
import { learn } from '../../core/progression.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';
import { JOBS } from '../../data/jobs.js';

const S = 2;
export const DISPLAY = 0.09;
const NAME_W = 92;
const COST_W = 26;
const ROW_H = 12;
const PAD = 8;
const CURSOR_W = 16;
const TITLE_H = 16;
const MEMBER_H = 12;
const HEADER_H = 10;

const jobKey = (job) => job.charAt(0).toUpperCase() + job.slice(1);

function drawCursor(g, x, y) {
  g.fillStyle = PALETTE.paper;
  g.beginPath(); g.moveTo(x + 3, y + 2); g.lineTo(x + 13, y + 8); g.lineTo(x + 3, y + 14); g.closePath(); g.fill();
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = PALETTE['gold-light'];
  g.fillRect(x + 12, y + 7, 2, 2);
}

// Only abilities of the member's current job, cheapest first.
export function learnable(state, memberIdx) {
  const unit = state.party[memberIdx];
  const key = unit.job.toLowerCase();
  return ABILITIES
    .filter((a) => a.job.toLowerCase() === key)
    .sort((a, b) => a.jp - b.jp || a.mp - b.mp);
}

export function renderLearnMenu(state, memberIdx, cursorIdx) {
  const member = state.party[memberIdx];
  const list = learnable(state, memberIdx);
  const pool = member.jp[member.job.toLowerCase()] ?? 0;

  const W = CURSOR_W + PAD * 2 + NAME_W + COST_W + PAD * 2;
  const H = TITLE_H + MEMBER_H + HEADER_H + PAD + ROW_H * list.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'LEARN', 'panel');

  drawText(g, `${member.name}  ${jobKey(member.job)}  JP ${pool}`,
    PAD * S, (TITLE_H + 2) * S, { colour: PALETTE.gold, scale: 1, shadow: false });

  const headerY = (TITLE_H + MEMBER_H + HEADER_H - 2) * S;
  drawText(g, 'Ability', (CURSOR_W + PAD) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'JP', (CURSOR_W + PAD + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  if (list.length === 0) {
    drawText(g, 'No abilities', (CURSOR_W + PAD) * S, (TITLE_H + MEMBER_H + HEADER_H + PAD) * S, { colour: PALETTE['stone-mid'], scale: 1, shadow: false });
    return { canvas: c, w: c.width, h: c.height };
  }

  list.forEach((a, idx) => {
    const rowY = (TITLE_H + MEMBER_H + HEADER_H + PAD + idx * ROW_H) * S;
    const known = member.abilities.learned.includes(a.id);
    const affordable = pool >= a.jp;

    if (idx === cursorIdx) drawCursor(g, PAD * S, rowY - 2 * S);

    const colour = known ? PALETTE['stone-mid'] : affordable ? PALETTE.paper : PALETTE['stone-light'];
    drawText(g, known ? `${a.name}` : a.name, (CURSOR_W + PAD) * S, rowY, { colour, scale: 1, shadow: false });
    drawText(g, known ? '—' : String(a.jp), (CURSOR_W + PAD + NAME_W) * S, rowY, { colour, scale: 1, shadow: false });
  });

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  const memberIdx = ctx.memberIdx ?? 0;
  const unit = state.party[memberIdx];
  const pool = unit.jp[unit.job.toLowerCase()] ?? 0;

  let cursorIdx = Math.max(0, learnable(state, memberIdx).findIndex((a) => !unit.abilities.learned.includes(a.id)));
  if (cursorIdx === -1) cursorIdx = 0;

  const { canvas, w, h } = renderLearnMenu(state, memberIdx, cursorIdx);
  let tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY), mat);
  mesh.scale.setScalar(1 / DISPLAY);
  ctx.scene.add(mesh);

  function redraw() {
    const { canvas: c } = renderLearnMenu(state, memberIdx, cursorIdx);
    tex.dispose();
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.map = tex;
    mat.needsUpdate = true;
  }

  function key(name) {
    const list = learnable(state, memberIdx);
    if (name === 'up') {
      cursorIdx = Math.max(0, cursorIdx - 1);
    } else if (name === 'down') {
      cursorIdx = Math.min(list.length - 1, cursorIdx + 1);
    } else if (name === 'confirm') {
      learn(unit, list[cursorIdx].id);
    } else if (name === 'cancel') {
      return 'close';
    }
    redraw();
    return null;
  }

  return {
    mesh,
    key,
    dispose() {
      ctx.scene.remove(mesh);
      mat.dispose();
      mesh.geometry.dispose();
      tex.dispose();
    },
  };
}