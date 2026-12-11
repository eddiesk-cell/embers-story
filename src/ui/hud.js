// m-ui-hud — in-battle HUD: single active-unit stats panel + minimap (ARCHITECTURE §src/ui/hud.js).
// createHud(layer) -> {update(b), dispose()}. Imports only src/ui/frames.js + src/art/font.js.
// Canvas backing store is W*S x H*S, CSS same size in px (1:1), pixelated, no setTransform.
// Every coordinate written as designPx * S. frame(g, x*S, y*S, w, h, title, style).
import { frame } from './frames.js';
import { drawText, measure } from '../art/font.js';

const S = 2;
const PANEL_W = 128, PANEL_H = 90;
const HP_W = 60, HP_H = 6, MP_H = 4;
const TILE = 4, TILE_GAP = 1, MINI_PAD = 6, MINI_TITLE = 12;

const INK = '#241c2c', PAPER = '#efe6d8';
const HP_FULL = '#4ae05a', HP_MID = '#ffb02e', HP_LOW = '#ff4a3a';
const MP_FILL = '#4a8aff', BLUE = '#4aa8ff', RED = '#ff4a3a', GOLD = '#d0a030';

const hpColour = (frac) => (frac > 0.5 ? HP_FULL : frac > 0.25 ? HP_MID : HP_LOW);

export function createHud(layer) {
  function update(b) {
    while (layer.children.length > 0) layer.removeChild(layer.children[0]);
    if (!b || !b.units) return;

    const units = b.units.filter((u) => u && u.hp > 0);
    if (!units.length) return;

    const active = b.active || units.find((u) => u.team === 'player' && u.hp > 0) || units[0];
    if (!active) return;

    const miniN = b.mapSize || 0;
    const miniW = miniN ? miniN * (TILE + TILE_GAP) - TILE_GAP + MINI_PAD * 2 + 8 : 0;
    const miniH = miniN ? miniN * (TILE + TILE_GAP) - TILE_GAP + MINI_PAD * 2 + MINI_TITLE + 8 : 0;
    const cssW = miniN ? PANEL_W + 8 + miniW : PANEL_W;
    const cssH = Math.max(PANEL_H, miniH);

    const c = document.createElement('canvas');
    c.width = cssW * S;
    c.height = cssH * S;
    c.style.width = `${cssW}px`;
    c.style.height = `${cssH}px`;
    c.style.imageRendering = 'pixelated';
    c.style.position = 'absolute';
    c.style.top = '68px';
    c.style.left = '16px';
    c.style.pointerEvents = 'none';
    layer.appendChild(c);

    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    // Stats panel — one active unit, 128 design px wide.
    frame(g, 0, 0, PANEL_W, PANEL_H, '', 'panel');
    const px = 6;
    drawText(g, active.name, px * S, 14 * S, { colour: PAPER, scale: S, shadow: false });
    drawText(g, `${active.job || ''} Lv${active.level || 1}`, px * S, 24 * S, { colour: '#8a84a0', scale: S, shadow: false });
    drawText(g, `HP ${active.hp ?? 0}/${active.maxHp ?? 0}`, px * S, 36 * S, { colour: PAPER, scale: S, shadow: false });
    const hpFrac = (active.hp ?? 0) / (active.maxHp ?? 1);
    bar(g, px * S, 44 * S, HP_W, HP_H, hpFrac, hpColour(hpFrac));
    drawText(g, `MP ${active.mp ?? 0}/${active.maxMp ?? 0}`, px * S, 54 * S, { colour: PAPER, scale: S, shadow: false });
    bar(g, px * S, 62 * S, HP_W, MP_H, (active.mp ?? 0) / (active.maxMp ?? 1), MP_FILL);
    drawText(g, `CT ${active.ct ?? 0}`, px * S, 74 * S, { colour: PAPER, scale: S, shadow: false });

    // GDD §6: status effects on active unit.
    if (active.statuses && active.statuses.length > 0) {
      const statusText = active.statuses.map((s) => s.id).join(' ');
      drawText(g, statusText, px * S, 84 * S, { colour: GOLD, scale: S, shadow: false });
    }

    if (miniN) drawMinimap(g, b, active, (PANEL_W + 8) * S, 0);
  }

  function bar(g, x, y, w, h, frac, fill) {
    g.fillStyle = INK;
    g.fillRect(x, y, w * S, h * S);
    g.fillStyle = fill;
    g.fillRect(x + S, y + S, Math.round((w - 2) * S * Math.max(0, Math.min(1, frac))), (h - 2) * S);
    g.fillStyle = PAPER;
    g.fillRect(x + S, y + S, (w - 2) * S, S);
  }

  function drawMinimap(g, b, active, ox, oy) {
    const n = b.mapSize || 12;
    const inner = n * (TILE + TILE_GAP) - TILE_GAP;
    const w = inner + MINI_PAD * 2 + 8;
    const h = inner + MINI_PAD * 2 + MINI_TITLE + 8;
    frame(g, ox, oy, w, h, 'MAP', 'panel');
    for (const u of b.units) {
      if (!u || u.hp <= 0) continue;
      const isEnemy = u.team === 'enemy' || u.side === 'enemy';
      const isActive = u === active;
      g.fillStyle = isActive ? GOLD : isEnemy ? RED : BLUE;
      g.fillRect(ox + (MINI_PAD + 4) * S + u.x * (TILE + TILE_GAP) * S, oy + (MINI_TITLE + MINI_PAD + 4) * S + u.y * (TILE + TILE_GAP) * S, TILE * S, TILE * S);
    }
  }

  function dispose() {
    while (layer.children.length > 0) layer.removeChild(layer.children[0]);
  }

  return { update, dispose };
}