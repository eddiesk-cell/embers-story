// m-ui-menus-party — party order and stats menu (GDD §4).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';
import { JOBS } from '../../data/jobs.js';

const S = 2;
const DISPLAY = 0.09;
const NAME_W = 40;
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
  // ART §9: 16x16 arrow, paper fill, ink outline, gold-light tip. Drawn to the left of the row.
  g.fillStyle = PALETTE.paper;
  g.beginPath(); g.moveTo(x + 3, y + 2); g.lineTo(x + 13, y + 8); g.lineTo(x + 3, y + 14); g.closePath(); g.fill();
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = PALETTE['gold-light'];
  g.fillRect(x + 12, y + 7, 2, 2);
}

export function renderPartyMenu(state, cursorIdx, pickedIdx) {
  const party = state.party;
  const W = CURSOR_W + PAD * 2 + NAME_W + JOB_W + LV_W + COL_W * STAT_KEYS.length;
  const H = TITLE_H + HEADER_H + PAD + ROW_H * party.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'PARTY', 'panel');

  const headerY = (TITLE_H + HEADER_H - 2) * S;
  const COL_X = CURSOR_W + PAD;
  drawText(g, 'Name', COL_X * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'Job', (COL_X + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'Lv', (COL_X + NAME_W + JOB_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  STAT_KEYS.forEach((k, i) => {
    drawText(g, k, (COL_X + NAME_W + JOB_W + LV_W + i * COL_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  });

  party.forEach((unit, idx) => {
    const stats = computeStats(unit);
    const rowY = (TITLE_H + HEADER_H + PAD + idx * ROW_H) * S;

    if (idx === cursorIdx) drawCursor(g, PAD * S, rowY - 2);

    const nameColour = idx === pickedIdx ? PALETTE.gold : PALETTE['gold-light'];
    drawText(g, unit.name, COL_X * S, rowY, { colour: nameColour, scale: 1, shadow: false });

    const jn = jobName(unit.job);
    drawText(g, jn, (COL_X + NAME_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });

    drawText(g, String(unit.level), (COL_X + NAME_W + JOB_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });

    STAT_KEYS.forEach((k, i) => {
      drawText(g, String(stats[k]), (COL_X + NAME_W + JOB_W + LV_W + i * COL_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
    });
  });

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  let cursorIdx = 0;
  let pickedIdx = null;

  const { canvas, w, h } = renderPartyMenu(state, cursorIdx, pickedIdx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const geo = new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY);
  const mesh = new THREE.Mesh(geo, mat);
  ctx.scene.add(mesh);

  function redraw() {
    const { canvas: c } = renderPartyMenu(state, cursorIdx, pickedIdx);
    tex.image = c;
    tex.needsUpdate = true;
  }

  function key(name) {
    const party = state.party;
    if (name === 'up') {
      cursorIdx = Math.max(0, cursorIdx - 1);
    } else if (name === 'down') {
      cursorIdx = Math.min(party.length - 1, cursorIdx + 1);
    } else if (name === 'confirm') {
      if (pickedIdx === null) {
        pickedIdx = cursorIdx;
      } else if (pickedIdx !== cursorIdx) {
        const tmp = party[pickedIdx];
        party[pickedIdx] = party[cursorIdx];
        party[cursorIdx] = tmp;
        pickedIdx = null;
      } else {
        pickedIdx = null;
      }
    } else if (name === 'cancel') {
      if (pickedIdx !== null) {
        pickedIdx = null;
      } else {
        return 'close';
      }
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
      geo.dispose();
      tex.dispose();
    },
  };
}