// m-ui-menus-party — party order and stats menu (GDD §4).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';
import { JOBS } from '../../data/jobs.js';
import { openMenu } from './index.js';

const S = 2;
const DISPLAY = 0.09;
const NAME_W = 56;
const JOB_W  = 44;
const LV_W   = 14;
const ROW_H  = 12;
const PAD    = 8;
const CURSOR_W = 16;
const TITLE_H = 16;
const HEADER_H = 10;
const STAT_KEYS = ['PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];
const COL_W = 16;

function jobName(job) {
  const key = job.charAt(0).toUpperCase() + job.slice(1);
  return JOBS[key] ? key : job;
}

function computeStats(unit) {
  const job = jobName(unit.job).toLowerCase();
  const g = unit.level - 1;
  const base = JOBS[jobName(unit.job)].base;
  const growths = JOBS[jobName(unit.job)].growths;
  const stats = {};
  STAT_KEYS.forEach((k, i) => { stats[k] = base[k] + growths[i] * g; });
  return stats;
}

function drawCursor(g, x, y) {
  g.fillStyle = PALETTE.paper;
  g.beginPath(); g.moveTo(x + 3, y + 2); g.lineTo(x + 13, y + 8); g.lineTo(x + 3, y + 14); g.closePath(); g.fill();
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = PALETTE['gold-light'];
  g.fillRect(x + 12, y + 7, 2, 2);
}

const ACTIONS = ['Job', 'Equip', 'Learn', 'Move'];
const ACTION_W = 30;

export function renderPartyMenu(state, cursorIdx, pickedIdx, actionIdx = null, moving = false) {
  const party = state.party;
  const picked = pickedIdx !== null ? party[pickedIdx] : null;
  const showList = !picked || moving;
  const W = showList
    ? CURSOR_W + PAD * 2 + NAME_W + JOB_W + LV_W + COL_W * STAT_KEYS.length
    : CURSOR_W + PAD * 2 + ACTION_W;
  const H = TITLE_H + HEADER_H + PAD + ROW_H * (showList ? party.length : ACTIONS.length) + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, picked ? `${jobName(picked.job)} ${picked.name}` : 'PARTY', 'panel');

  const COL_X = CURSOR_W + PAD;
  const bodyY = TITLE_H + HEADER_H + PAD;

  if (!showList) {
    ACTIONS.forEach((label, idx) => {
      const rowY = (bodyY + idx * ROW_H) * S;
      if (idx === actionIdx) drawCursor(g, PAD * S, rowY - 2);
      drawText(g, label, COL_X * S, rowY, { colour: idx === actionIdx ? PALETTE.gold : PALETTE.paper, scale: 1, shadow: false });
    });
  } else {
    const headerY = (TITLE_H + HEADER_H - 2) * S;
    drawText(g, 'Name', COL_X * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
    drawText(g, 'Job', (COL_X + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
    drawText(g, 'Lv', (COL_X + NAME_W + JOB_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
    STAT_KEYS.forEach((k, i) => {
      drawText(g, k, (COL_X + NAME_W + JOB_W + LV_W + i * COL_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
    });

    party.forEach((unit, idx) => {
      const stats = computeStats(unit);
      const rowY = (bodyY + idx * ROW_H) * S;

      if (idx === cursorIdx) drawCursor(g, PAD * S, rowY - 2);

      const nameColour = idx === pickedIdx ? PALETTE.gold : PALETTE['gold-light'];
      drawText(g, unit.name, COL_X * S, rowY, { colour: nameColour, scale: 1, shadow: false });

      drawText(g, jobName(unit.job), (COL_X + NAME_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
      drawText(g, String(unit.level), (COL_X + NAME_W + JOB_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });

      STAT_KEYS.forEach((k, i) => {
        drawText(g, String(stats[k]), (COL_X + NAME_W + JOB_W + LV_W + i * COL_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
      });
    });
  }

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  let cursorIdx = 0;
  let pickedIdx = null;
  let actionIdx = 0;
  let hidden = false;

  const { canvas, w, h } = renderPartyMenu(state, cursorIdx, pickedIdx, actionIdx, pickedIdx !== null && actionIdx === 3);
  let tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY), mat);
  mesh.scale.setScalar(1 / DISPLAY);
  ctx.scene.add(mesh);

  function redraw() {
    const { canvas: c, w: cw, h: ch } = renderPartyMenu(state, cursorIdx, pickedIdx, actionIdx, pickedIdx !== null && actionIdx === 3);
    // A texture cannot change size in place: replace the texture and geometry together.
    tex.dispose();
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.map = tex;
    mat.needsUpdate = true;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(cw * DISPLAY, ch * DISPLAY);
  }

  function choose(idx) {
    if (idx === 3) {
      // Move: the old reorder — pick the member to swap the cursor row into.
      pickedIdx = cursorIdx;
      return null;
    }
    hidden = true;
    ctx.scene.remove(mesh);
    const m = openMenu({ 0: 'jobs', 1: 'equipment', 2: 'learn' }[idx], { scene: ctx.scene, input: ctx.input, memberIdx: pickedIdx });
    m.done.then(() => { hidden = false; ctx.scene.add(mesh); redraw(); });
    return 'hidden';
  }

  function key(name) {
    const party = state.party;
    if (hidden) return null;
    if (pickedIdx !== null && actionIdx === 3) {
      // Reorder: confirm on a different row swaps; confirm on the picked row exits.
      if (name === 'up') cursorIdx = Math.max(0, cursorIdx - 1);
      else if (name === 'down') cursorIdx = Math.min(party.length - 1, cursorIdx + 1);
      else if (name === 'confirm') {
        if (cursorIdx === pickedIdx) { pickedIdx = null; }
        else {
          const tmp = party[pickedIdx];
          party[pickedIdx] = party[cursorIdx];
          party[cursorIdx] = tmp;
          pickedIdx = cursorIdx;
        }
      } else if (name === 'cancel') { pickedIdx = null; actionIdx = 0; }
    } else if (pickedIdx !== null) {
      if (name === 'up') {
        actionIdx = Math.max(0, actionIdx - 1);
      } else if (name === 'down') {
        actionIdx = Math.min(ACTIONS.length - 1, actionIdx + 1);
      } else if (name === 'confirm') {
        return choose(actionIdx);
      } else if (name === 'cancel') {
        pickedIdx = null;
        actionIdx = 0;
      }
    } else if (name === 'up') {
      cursorIdx = Math.max(0, cursorIdx - 1);
    } else if (name === 'down') {
      cursorIdx = Math.min(party.length - 1, cursorIdx + 1);
    } else if (name === 'confirm') {
      pickedIdx = cursorIdx;
      actionIdx = 0;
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