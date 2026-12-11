// m-ui-menus-shop — buy/sell with stock stages (GDD §10).
// MenuHandle contract: open(ctx) -> { mesh, key(name), dispose() }.
// Imports: src/ui/frames.js, src/data/shop.js, src/core/state.js.
import * as THREE from 'three';
import { frame } from '../frames.js';
import { stockFor, price } from '../../data/shop.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';

const S = 2;
export const DISPLAY = 0.09;
const ROW_H = 12;
const PAD = 8;
const CURSOR_W = 16;
const TITLE_H = 16;
const HEADER_H = 10;
const FOOT_H = 10;
const NAME_W = 68;
const PRICE_W = 34;
const TABS = ['Buy', 'Sell'];

function drawCursor(g, x, y) {
  // ART §9: 16x16 arrow, paper fill, ink outline, gold-light tip, left of the row.
  g.fillStyle = PALETTE.paper;
  g.beginPath(); g.moveTo(x + 3, y + 2); g.lineTo(x + 13, y + 8); g.lineTo(x + 3, y + 14); g.closePath(); g.fill();
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = PALETTE['gold-light'];
  g.fillRect(x + 12, y + 7, 2, 2);
}

// Rows are live: stock list for Buy, owned inventory for Sell.
const ALL = stockFor(4);
const byId = new Map(ALL.map((i) => [i.id, i]));

function rows(state, tab) {
  if (tab === 'Buy') return stockFor(state.progress.stage).map((item) => ({ item, count: null }));
  const owned = [];
  for (const [id, count] of Object.entries(state.inventory.items)) {
    const item = byId.get(id);
    if (item && count > 0) owned.push({ item, count });
  }
  return owned;
}

export function renderShopMenu(state, tab, cursorIdx) {
  const list = rows(state, tab);
  const W = CURSOR_W + PAD * 2 + NAME_W + PRICE_W;
  const H = TITLE_H + HEADER_H + FOOT_H + PAD + ROW_H * Math.max(1, list.length) + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'SHOP', 'panel');

  // Tabs row.
  const tabY = (TITLE_H + 1) * S;
  TABS.forEach((t, i) => {
    const col = t === tab ? PALETTE.gold : PALETTE['stone-light'];
    drawText(g, t, (PAD + i * 30) * S, tabY, { colour: col, scale: 1, shadow: false });
  });

  // Header.
  const headerY = (TITLE_H + HEADER_H - 2) * S;
  const COL_X = CURSOR_W + PAD;
  drawText(g, tab === 'Buy' ? 'Item' : 'Owned', COL_X * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, tab === 'Buy' ? 'Price' : 'Sell', (COL_X + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  list.forEach((row, idx) => {
    const rowY = (TITLE_H + HEADER_H + FOOT_H + PAD + idx * ROW_H) * S;
    if (idx === cursorIdx) drawCursor(g, PAD * S, rowY - 2 * S);

    const { item, count } = row;
    const afford = tab === 'Buy' ? item.price <= state.marks : true;
    const nameColour = tab === 'Buy' ? (afford ? PALETTE.paper : PALETTE['stone-mid']) : PALETTE.paper;

    drawText(g, count ? `${item.name} x${count}` : item.name, COL_X * S, rowY, { colour: nameColour, scale: 1, shadow: false });
    const cost = tab === 'Buy' ? item.price : price(item);
    drawText(g, String(cost), (COL_X + NAME_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
  });

  // Footer: marks purse.
  drawText(g, `Marks ${state.marks}`, PAD * S, (TITLE_H + HEADER_H + FOOT_H - 2) * S, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

  return { canvas: c, w: c.width, h: c.height };
}

export function open(ctx) {
  const state = getState();
  let tab = 'Buy';
  let cursorIdx = 0;

  const { canvas, w, h } = renderShopMenu(state, tab, cursorIdx);
  let tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY), mat);
  mesh.scale.setScalar(1 / DISPLAY);
  ctx.scene.add(mesh);

  function redraw() {
    const { canvas: c, w: nw, h: nh } = renderShopMenu(state, tab, cursorIdx);
    tex.dispose();
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.map = tex;
    mat.needsUpdate = true;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(nw * DISPLAY, nh * DISPLAY);
  }

  function clampCursor() {
    cursorIdx = Math.max(0, Math.min(rows(state, tab).length - 1, cursorIdx));
  }

  function key(name) {
    const list = rows(state, tab);
    if (name === 'up') {
      cursorIdx = Math.max(0, cursorIdx - 1);
    } else if (name === 'down') {
      cursorIdx = Math.min(list.length - 1, cursorIdx + 1);
    } else if (name === 'left' || name === 'right') {
      tab = name === 'left' ? 'Buy' : 'Sell';
      cursorIdx = 0;
    } else if (name === 'confirm') {
      const item = rows(state, tab)[cursorIdx]?.item || null;
      if (item) {
        if (tab === 'Buy' && state.marks >= item.price) {
          state.marks -= item.price;
          state.inventory.items[item.id] = (state.inventory.items[item.id] || 0) + 1;
        } else if (tab === 'Sell') {
          const owned = state.inventory.items[item.id] || 0;
          if (owned > 0) {
            state.inventory.items[item.id] = owned - 1;
            state.marks += price(item);
          }
        }
      }
      clampCursor();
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