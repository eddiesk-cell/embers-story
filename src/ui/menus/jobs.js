// m-ui-menus-jobs — free job switch outside battle (GDD §4/§9).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { getState } from '../../core/state.js';
import { switchJob } from '../../core/progression.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';
import { JOBS } from '../../data/jobs.js';

const S = 2;
export const DISPLAY = 0.09;
const NAME_W = 52;
const COL_W = 40;
const ROW_H = 12;
const PAD = 8;
const CURSOR_W = 16;
const TITLE_H = 16;
const HEADER_H = 10;
const MEMBER_H = 12;
const COLS = ['Move', 'Jump', 'PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];

const jobKey = (job) => job.charAt(0).toUpperCase() + job.slice(1);

function jobStat(job, k) {
  if (k === 'Move') return job.move;
  if (k === 'Jump') return job.jump;
  return job.base[k]; // Lv1 stats as drawn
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

function renderMenu(state, memberIdx, cursorIdx) {
  const member = state.party[memberIdx];
  const W = CURSOR_W + PAD * 2 + NAME_W + COL_W * COLS.length;
  const H = TITLE_H + MEMBER_H + HEADER_H + PAD + ROW_H * Object.keys(JOBS).length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'SWITCH JOB', 'panel');

  drawText(g, `${member.name}  Lv${member.level}  ${jobKey(member.job)}`,
    PAD * S, (TITLE_H + 2) * S, { colour: PALETTE.gold, scale: 1, shadow: false });

  const headerY = (TITLE_H + MEMBER_H + HEADER_H - 2) * S;
  drawText(g, 'Job', (CURSOR_W + PAD) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  COLS.forEach((k, i) => {
    drawText(g, k, (CURSOR_W + PAD + NAME_W + i * COL_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  });

  Object.keys(JOBS).forEach((jobName, idx) => {
    const job = JOBS[jobName];
    const rowY = (TITLE_H + MEMBER_H + HEADER_H + PAD + idx * ROW_H) * S;
    const isCurrent = member.job === jobName.toLowerCase();

    if (idx === cursorIdx) drawCursor(g, PAD * S, rowY - 2 * S);

    drawText(g, jobName, (CURSOR_W + PAD) * S, rowY, { colour: isCurrent ? PALETTE.gold : PALETTE.paper, scale: 1, shadow: false });
    COLS.forEach((k, i) => {
      drawText(g, String(jobStat(job, k)), (CURSOR_W + PAD + NAME_W + i * COL_W) * S, rowY, { colour: isCurrent ? PALETTE.gold : PALETTE.paper, scale: 1, shadow: false });
    });
  });

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  let memberIdx = ctx.memberIdx ?? 0;
  let cursorIdx = 0;

  const { canvas, w, h } = renderMenu(state, memberIdx, cursorIdx);
  let tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY), mat);
  mesh.scale.setScalar(1 / DISPLAY);
  ctx.scene.add(mesh);

  function redraw() {
    const { canvas: c } = renderMenu(state, memberIdx, cursorIdx);
    tex.dispose();
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.map = tex;
    mat.needsUpdate = true;
  }

  function key(name) {
    const jobs = Object.keys(JOBS);
    if (name === 'up') {
      cursorIdx = Math.max(0, cursorIdx - 1);
    } else if (name === 'down') {
      cursorIdx = Math.min(jobs.length - 1, cursorIdx + 1);
    } else if (name === 'left') {
      memberIdx = (memberIdx - 1 + state.party.length) % state.party.length;
      cursorIdx = 0;
    } else if (name === 'right') {
      memberIdx = (memberIdx + 1) % state.party.length;
      cursorIdx = 0;
    } else if (name === 'confirm') {
      switchJob(state.party[memberIdx], jobs[cursorIdx].toLowerCase());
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