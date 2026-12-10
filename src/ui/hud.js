// m-ui-hud — in-battle HUD: unit stats panel + minimap (ARCHITECTURE §src/ui/hud.js).
// createHud(layer) -> {update(b), dispose()}. Imports only src/ui/frames.js + src/art/font.js.
// ART §9: HP bar 6 px tall, MP bar 4 px tall, 32 px wide, 1 px ink border, 1 px paper
// top glint; HP fill #4ae05a -> #ffb02e -> #ff4a3a by percentage, MP fill #4a8aff.
// Minimap: one tile per unit, player/guest dots ui-blue, enemy dots ui-red, dead dropped.
// DOM is built lazily on first non-empty update so the module loads in Node (turnbar pattern).
// Canvas backing store is 2x so frames.js (S=2) draws at full resolution; CSS size stays 1x.
import { frame } from './frames.js';
import { drawText, measure } from '../art/font.js';

const SCALE = 2;
const PANEL_W = 96, PANEL_H = 64;
const ROW_H = 13;
const HP_W = 32, HP_H = 6, MP_H = 4;
const TILE = 6, TILE_GAP = 1, MINI_PAD = 6, MINI_TITLE = 12;

// ART §9 colours, inlined (shortcut: avoids a palette import so Node stays DOM-free).
const INK = '#241c2c', PAPER = '#efe6d8';
const HP_FULL = '#4ae05a', HP_MID = '#ffb02e', HP_LOW = '#ff4a3a';
const MP_FILL = '#4a8aff', BLUE = '#4aa8ff', RED = '#ff4a3a';

const hpColour = (frac) => (frac > 0.5 ? HP_FULL : frac > 0.25 ? HP_MID : HP_LOW);

export function createHud(layer) {
  let dom = null;

  function ensureDom() {
    if (dom) return;
    const root = document.createElement('div');
    root.style.position = 'absolute';
    root.style.top = '0';
    root.style.left = '0';
    layer.appendChild(root);
    dom = { root };
  }

  function clear() {
    while (layer.children.length > 0) layer.removeChild(layer.children[0]);
  }

  // ART §9: bar at (x,y), 32 px wide, h tall, 1 px ink border + 1 px paper top glint.
  function bar(g, x, y, h, frac, fill) {
    g.fillStyle = INK;
    g.fillRect(x, y, HP_W, h);
    g.fillStyle = fill;
    g.fillRect(x + 1, y + 1, Math.round((HP_W - 2) * Math.max(0, Math.min(1, frac))), h - 2);
    g.fillStyle = PAPER;
    g.fillRect(x + 1, y + 1, HP_W - 2, 1);
  }

  function unitRow(g, u, y) {
    drawText(g, u.name, 4, y, { colour: PAPER, scale: 1, shadow: false });
    drawText(g, u.job, PANEL_W - 4 - measure(u.job).w, y, { colour: '#8a84a0', scale: 1, shadow: false });
    const hp = (u.hp ?? 0) / (u.maxHp ?? 1);
    const mp = u.maxMp ? (u.mp ?? 0) / u.maxMp : 0;
    bar(g, 4, y + 7, HP_H, hp, hpColour(hp));
    bar(g, 4 + HP_W + 2, y + 7, MP_H, mp, MP_FILL);
  }

  // Minimap: mapSize from b, units by x/y; enemies red, everyone else blue.
  function drawMinimap(g, b, ox, oy) {
    const n = b.mapSize ?? 12;
    const inner = n * (TILE + TILE_GAP) - TILE_GAP;
    const w = inner + MINI_PAD * 2, h = inner + MINI_PAD * 2 + MINI_TITLE;
    frame(g, ox, oy, w, h, 'MAP', 'panel');
    for (const u of b.units) {
      if (!u || u.hp <= 0) continue;
      g.fillStyle = (u.team === 'enemy' || u.side === 'enemy') ? RED : BLUE;
      g.fillRect(ox + MINI_PAD + u.x * (TILE + TILE_GAP), oy + MINI_TITLE + MINI_PAD + u.y * (TILE + TILE_GAP), TILE, TILE);
    }
    return { w, h };
  }

  function update(b) {
    const units = (b && b.units || []).filter((u) => u && u.hp > 0);
    clear();
    if (!units.length) return;

    if (typeof document === 'undefined') {
      for (const u of units) layer.appendChild({ unit: u });
      return;
    }

    ensureDom();
    const c = document.createElement('canvas');
    const rows = PANEL_H + 4 + units.length * ROW_H;
    // Width includes the minimap so it is never clipped off the backing store.
    const miniN = (b && b.mapSize) || 0;
    const miniW = miniN ? miniN * (TILE + TILE_GAP) - TILE_GAP + MINI_PAD * 2 + 8 : 0;
    const cssW = PANEL_W + miniW;
    c.width = cssW * SCALE; c.height = rows * SCALE;
    c.style.width = `${cssW}px`; c.style.height = `${rows}px`;
    c.style.imageRendering = 'pixelated';
    c.style.position = 'absolute';
    c.style.top = '0'; c.style.left = '0';
    c.style.pointerEvents = 'none';
    dom.root.appendChild(c);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    // Scale so frame() (S=2) and drawText scale:1 land 1:1 on the 2x backing store.
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);

    frame(g, 0, 0, PANEL_W, PANEL_H, 'PARTY', 'panel');
    units.slice(0, 4).forEach((u, i) => unitRow(g, u, PANEL_H + 6 + i * ROW_H));

    if (b && b.mapSize) {
      const n = b.mapSize;
      const inner = n * (TILE + TILE_GAP) - TILE_GAP;
      const w = inner + MINI_PAD * 2, h = inner + MINI_PAD * 2 + MINI_TITLE;
      drawMinimap(g, b, PANEL_W + 8, 0);
    }
  }

  function dispose() {
    clear();
    dom = null;
  }

  return { update, dispose };
}