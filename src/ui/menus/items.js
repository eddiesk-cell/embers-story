// m-ui-menus-items — consumable use menu (GDD §7).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { ITEMS } from '../../data/items.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';
import { JOBS } from '../../data/jobs.js';

const S = 2;
export const DISPLAY = 0.09;
const NAME_W = 96;
const COL_W = 72;
const ROW_H = 12;
const PAD = 8;
const TITLE_H = 16;
const HEADER_H = 10;
const CURSOR_W = 16;
const STAT_KEYS = ['PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];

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

const consumables = ITEMS.filter(i => i.kind === 'consumable');

function ownedConsumables(state) {
  return consumables.filter(i => (state.inventory.items[i.id] || 0) > 0);
}

function itemUsable(item) {
  return item.heal || item.mp;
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

function itemEffect(item) {
  if (item.heal) return `+${item.heal} HP`;
  if (item.mp) return `+${item.mp} MP`;
  if (item.removes) return `Rem ${item.removes}`;
  if (item.reviveHpPct) return `Revive ${item.reviveHpPct}%`;
  if (item.status) return item.status;
  return '';
}

function renderMemberList(state, memberIdx, item) {
  const party = state.party;
  const NAME_W_M = 48;
  const HP_W = 24;
  const CURSOR_W_M = 16;
  const W = CURSOR_W_M + PAD * 2 + NAME_W_M + HP_W;
  const H = TITLE_H + HEADER_H + PAD + ROW_H * party.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'USE ON', 'panel');

  const headerY = (TITLE_H + HEADER_H - 2) * S;
  const COL_X = CURSOR_W_M + PAD;
  drawText(g, 'Member', COL_X * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'HP', (COL_X + NAME_W_M) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  party.forEach((unit, idx) => {
    const rowY = (TITLE_H + HEADER_H + PAD + idx * ROW_H) * S;
    const stats = computeStats(unit);
    const maxHp = stats.HP;

    if (idx === memberIdx) drawCursor(g, PAD * S, rowY - 2);

    drawText(g, unit.name, COL_X * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
    drawText(g, `${unit.hp}/${maxHp}`, (COL_X + NAME_W_M) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
  });

  return { canvas: c, w: c.width, h: c.height };
}

function renderMenu(state, cursorIdx) {
  const owned = ownedConsumables(state);
  const W = CURSOR_W + PAD * 2 + NAME_W + COL_W;
  const H = TITLE_H + HEADER_H + PAD + ROW_H * owned.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'ITEMS', 'panel');

  const headerY = (TITLE_H + HEADER_H - 2) * S;
  const COL_X = CURSOR_W + PAD;
  drawText(g, 'Item', COL_X * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'Effect', (COL_X + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  owned.forEach((item, idx) => {
    const rowY = (TITLE_H + HEADER_H + PAD + idx * ROW_H) * S;
    const usable = itemUsable(item);
    const count = state.inventory.items[item.id] || 0;
    const nameStr = `${item.name}  x${count}`;

    if (idx === cursorIdx) drawCursor(g, PAD * S, rowY - 2);

    drawText(g, nameStr, COL_X * S, rowY, { colour: usable ? PALETTE.paper : PALETTE['stone-mid'], scale: 1, shadow: false });
    const effectStr = usable ? itemEffect(item) : 'battle only';
    drawText(g, effectStr, (COL_X + NAME_W) * S, rowY, { colour: usable ? PALETTE.paper : PALETTE['stone-mid'], scale: 1, shadow: false });
  });

  return { canvas: c, w: c.width, h: c.height, owned };
}

export function open(ctx) {
  const state = getState();
  let cursorIdx = 0;
  let memberIdx = 0;
  let inMemberList = false;
  let selectedItem = null;

  const { canvas, w, h } = renderMenu(state, cursorIdx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const geo = new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(1 / DISPLAY);
  ctx.scene.add(mesh);

  let owned = renderMenu(state, cursorIdx).owned;

  function redraw() {
    const r = inMemberList ? renderMemberList(state, memberIdx, selectedItem) : renderMenu(state, cursorIdx);
    tex.image = r.canvas;
    tex.needsUpdate = true;
    if (!inMemberList) owned = r.owned;
  }

  function key(name) {
    if (inMemberList) {
      if (name === 'up') {
        memberIdx = Math.max(0, memberIdx - 1);
      } else if (name === 'down') {
        memberIdx = Math.min(state.party.length - 1, memberIdx + 1);
      } else if (name === 'confirm') {
        const unit = state.party[memberIdx];
        const stats = computeStats(unit);
        if (selectedItem.heal) unit.hp = Math.min(unit.hp + selectedItem.heal, stats.HP);
        if (selectedItem.mp) unit.mp = Math.min(unit.mp + selectedItem.mp, 99);
        state.inventory.items[selectedItem.id]--;
        inMemberList = false;
      } else if (name === 'cancel') {
        inMemberList = false;
      }
      redraw();
      return null;
    }

    if (name === 'up') {
      cursorIdx = Math.max(0, cursorIdx - 1);
    } else if (name === 'down') {
      cursorIdx = Math.min(owned.length - 1, cursorIdx + 1);
    } else if (name === 'confirm') {
      const item = owned[cursorIdx];
      if (!item || !itemUsable(item)) return null;
      selectedItem = item;
      memberIdx = 0;
      inMemberList = true;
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
      geo.dispose();
      tex.dispose();
    },
  };
}