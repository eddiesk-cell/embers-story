// m-ui-menus-equipment — equip/unequip by slot (GDD §7).
// Imports: src/ui/frames.js, src/data/items.js, src/core/state.js, src/art/font.js, src/art/palette.js.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { ITEMS } from '../../data/items.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';

const S = 2;
const DISPLAY = 0.06;
const SLOT_MAP = { weapon: 'Weapon', armor: 'Armor', helm: 'Helm', accessory: 'Access' };
const KIND_TO_SLOT = { weapon: 'weapon', armor: 'armor', helm: 'helm', accessory: 'accessory' };

function canEquip(item, unit) {
  if (!item.jobs) return false;
  if (item.jobs.includes('all')) return true;
  const job = unit.job.charAt(0).toUpperCase() + unit.job.slice(1);
  return item.jobs.includes(job);
}

export function renderEquipmentMenu(unit) {
  const ROW_H = 10;
  const NAME_W = 28;
  const STAT_W = 20;
  const PAD = 6;
  const TITLE_H = 12;
  const HEADER_H = 10;
  const W = PAD * 2 + NAME_W + STAT_W;
  const slots = ['weapon', 'armor', 'helm', 'accessory'];
  const allItems = ITEMS.filter(i => i.kind !== 'consumable');
  const H = TITLE_H + HEADER_H + PAD + ROW_H * allItems.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'EQUIP', 'panel');

  const headerY = (TITLE_H + HEADER_H - 3) * S;
  drawText(g, 'Item', PAD * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'Stats', (PAD + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  const equipped = unit.equipment || {};
  let rowIdx = 0;

  for (const kind of slots) {
    const slotName = SLOT_MAP[kind] || kind;
    drawText(g, `[${slotName}]`, PAD * S, (TITLE_H + HEADER_H + PAD + rowIdx * ROW_H) * S, { colour: PALETTE['ember-glow'], scale: 1, shadow: false });
    rowIdx++;

    const kindItems = allItems.filter(i => i.kind === kind);
    for (const item of kindItems) {
      const rowY = (TITLE_H + HEADER_H + PAD + rowIdx * ROW_H) * S;
      const isEquipped = equipped[kind] === item.id;
      const allowed = canEquip(item, unit);
      const nameColour = !allowed ? PALETTE['stone-mid'] : isEquipped ? PALETTE['ember-glow'] : PALETTE.paper;

      let statStr = '';
      if (item.kind === 'weapon') {
        statStr = `P${item.pow}`;
      } else if (item.pad !== undefined) {
        statStr = `D${item.pad}/${item.mad}`;
      } else if (item.effect) {
        statStr = item.effect;
      }

      drawText(g, item.name, PAD * S, rowY, { colour: nameColour, scale: 1, shadow: false });
      drawText(g, statStr, (PAD + NAME_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
      rowIdx++;
    }
  }

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  const unit = state.party[0];
  const { canvas, w, h } = renderEquipmentMenu(unit);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const geo = new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY);
  const mesh = new THREE.Mesh(geo, mat);
  ctx.scene.add(mesh);

  return {
    mesh,
    dispose() {
      ctx.scene.remove(mesh);
      mat.dispose();
      geo.dispose();
      tex.dispose();
    },
  };
}