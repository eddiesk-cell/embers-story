// m-ui-menus-equipment — equip/unequip by slot (GDD §7).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { ITEMS } from '../../data/items.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';
import { JOBS } from '../../data/jobs.js';

const S = 2;
const DISPLAY = 0.09;
const ROW_H = 16;
const NAME_W = 56;
const STAT_W = 48;
const PAD = 8;
const CURSOR_W = 16;
const TITLE_H = 16;
const HEADER_H = 12;
const SLOT_LABEL_W = 56;

function jobName(job) {
  const key = job.charAt(0).toUpperCase() + job.slice(1);
  return JOBS[key] ? key : job;
}

function canEquip(item, unit) {
  if (!item.jobs) return false;
  if (item.jobs.includes('all')) return true;
  return item.jobs.includes(jobName(unit.job));
}

function itemStat(item) {
  if (item.kind === 'weapon') return `P${item.pow}`;
  if (item.pad !== undefined && item.mad !== undefined) return `DEF ${item.pad} MDEF ${item.mad}`;
  if (item.effect) return item.effect;
  return '';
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

export function renderEquipmentMenu(state, memberIdx, panel, cursorIdx) {
  const party = state.party;
  const member = party[memberIdx];
  const slots = ['weapon', 'armor', 'helm', 'accessory'];
  
  const PANEL_W = SLOT_LABEL_W + PAD * 2 + NAME_W + STAT_W;
  const LEFT_W = SLOT_LABEL_W + PAD * 2 + NAME_W + STAT_W;
  const RIGHT_W = SLOT_LABEL_W + PAD * 2 + NAME_W + STAT_W;
  const GAP = 16;
  const W = LEFT_W + GAP + RIGHT_W;
  const H = Math.max(TITLE_H + HEADER_H + PAD + ROW_H * 4 + PAD, TITLE_H + HEADER_H + PAD + ROW_H * 5 + PAD);

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, LEFT_W, H, member.name, 'panel');
  
  const jn = jobName(member.job);
  drawText(g, `${jn} Lv${member.level}`, PAD * S, (TITLE_H + 4) * S, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  for (let i = 0; i < 4; i++) {
    const slot = slots[i];
    const rowY = (TITLE_H + HEADER_H + PAD + i * ROW_H) * S;
    
    if (panel === null && cursorIdx === i) drawCursor(g, PAD * S, rowY - 2);
    
    drawText(g, slot.charAt(0).toUpperCase() + slot.slice(1), (CURSOR_W + PAD) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
    
    const equipped = member.equipment[slot];
    const label = equipped ? ITEMS.find(it => it.id === equipped)?.name || '—' : '—';
    drawText(g, label, (CURSOR_W + PAD + SLOT_LABEL_W) * S, rowY, { colour: PALETTE['stone-light'], scale: 1, shadow: false });
  }

  frame(g, (LEFT_W + GAP) * S, 0, RIGHT_W, H, panel ? 'Choose' : '—', 'panel');
  
  if (panel) {
    const items = ITEMS.filter(it => {
      if (it.kind !== panel) return false;
      if (!canEquip(it, member)) return false;
      if ((state.inventory.items[it.id] || 0) === 0) return false;
      return true;
    });
    
    if (items.length === 0) {
      drawText(g, 'No items', ((LEFT_W + GAP + CURSOR_W + PAD)) * S, (TITLE_H + HEADER_H + PAD) * S, { colour: PALETTE['stone-mid'], scale: 1, shadow: false });
    } else {
      items.push({ id: '__remove__', name: '(remove)' });
      
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const rowY = (TITLE_H + HEADER_H + PAD + i * ROW_H) * S;
        const x0 = (LEFT_W + GAP) * S;
        
        if (cursorIdx === i) drawCursor(g, (LEFT_W + GAP + PAD) * S, rowY - 2);
        
        drawText(g, it.name, x0 + (CURSOR_W + PAD) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
        
        if (it.id !== '__remove__') {
          drawText(g, itemStat(it), x0 + (CURSOR_W + PAD + NAME_W) * S, rowY, { colour: PALETTE['stone-light'], scale: 1, shadow: false });
        }
      }
    }
  } else {
    drawText(g, '—', ((LEFT_W + GAP + CURSOR_W + PAD)) * S, (TITLE_H + HEADER_H + PAD) * S, { colour: PALETTE['stone-mid'], scale: 1, shadow: false });
  }

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  let memberIdx = ctx.memberIdx ?? 0;
  let panel = null;
  let cursorIdx = 0;

  const { canvas, w, h } = renderEquipmentMenu(state, memberIdx, panel, cursorIdx);
  let tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY), mat);
  mesh.scale.setScalar(1 / DISPLAY);
  ctx.scene.add(mesh);

  function redraw() {
    const { canvas: c } = renderEquipmentMenu(state, memberIdx, panel, cursorIdx);
    tex.dispose();
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.map = tex;
    mat.needsUpdate = true;
  }

  function key(name) {
    const party = state.party;
    const member = party[memberIdx];
    const slots = ['weapon', 'armor', 'helm', 'accessory'];

    if (panel === null) {
      if (name === 'left') {
        memberIdx = (memberIdx - 1 + party.length) % party.length;
        cursorIdx = 0;
      } else if (name === 'right') {
        memberIdx = (memberIdx + 1) % party.length;
        cursorIdx = 0;
      } else if (name === 'up') {
        cursorIdx = (cursorIdx - 1 + 4) % 4;
      } else if (name === 'down') {
        cursorIdx = (cursorIdx + 1) % 4;
      } else if (name === 'confirm') {
        panel = slots[cursorIdx];
        cursorIdx = 0;
      } else if (name === 'cancel') {
        return 'close';
      }
    } else {
      const items = ITEMS.filter(it => {
        if (it.kind !== panel) return false;
        if (!canEquip(it, member)) return false;
        if ((state.inventory.items[it.id] || 0) === 0) return false;
        return true;
      });
      items.push({ id: '__remove__', name: '(remove)' });

      if (name === 'up') {
        cursorIdx = (cursorIdx - 1 + items.length) % items.length;
      } else if (name === 'down') {
        cursorIdx = (cursorIdx + 1) % items.length;
      } else if (name === 'confirm') {
        const it = items[cursorIdx];
        if (it.id === '__remove__') {
          const old = member.equipment[panel];
          if (old) state.inventory.items[old] = (state.inventory.items[old] || 0) + 1;
          member.equipment[panel] = null;
        } else {
          const old = member.equipment[panel];
          if (old) state.inventory.items[old] = (state.inventory.items[old] || 0) + 1;
          member.equipment[panel] = it.id;
          state.inventory.items[it.id] -= 1;
        }
        panel = null;
        cursorIdx = 0;
      } else if (name === 'cancel') {
        panel = null;
        cursorIdx = 0;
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
      mesh.geometry.dispose();
      tex.dispose();
    },
  };
}