// m-ui-battlemenu — Move / Act / Wait / Status menu + target picking (GDD §11, §2, ART §9).
// createBattleMenu(layer) -> {show(b, unit): Promise<Action>, key(name), dispose()}.
// DOM canvas menu (1:1 pixelated, bottom-left); show() resolves one engine Action then hides.
import { frame } from './frames.js';
import { drawText } from '../art/font.js';
import { getState } from '../core/state.js';
import { byKind } from '../data/items.js';
import { moveRange } from '../battle/grid.js';
import { PALETTE } from '../art/palette.js';
import { bindMenuMouse } from './mouse.js';

const S = 2;
const ROW_H = 12;
const ROW_Y0 = 24;
const PAD = 8;
const MAX_ROWS = 8;
const KEYS_H = 14;
const MAIN = ['Move', 'Act', 'Wait', 'Status'];
const DIRS = ['N', 'E', 'S', 'W'];

const KEYS = 'Arrows: choose  Enter: confirm  Esc: back';

function drawCursor(g, x, y) {
  g.fillStyle = PALETTE.paper;
  g.beginPath(); g.moveTo(x + 3, y + 2); g.lineTo(x + 13, y + 8); g.lineTo(x + 3, y + 14); g.closePath(); g.fill();
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = PALETTE['gold-light'];
  g.fillRect(x + 12, y + 7, 2, 2);
}

export function createBattleMenu(layer) {
  let b = null, unit = null, mode = 'main', cursor = 0, scroll = 0, facingIdx = 2;
  let list = MAIN.slice(), resolve = null;

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.left = '16px';
  canvas.style.bottom = '16px';
  canvas.style.imageRendering = 'pixelated';
  canvas.style.pointerEvents = 'auto';
  canvas.style.display = 'none';
  layer.appendChild(canvas);

  function ownedConsumables() {
    const inv = getState().inventory.items;
    return byKind('consumable').filter((i) => (inv[i.id] ?? 0) > 0);
  }

  function entries(m) {
    if (m === 'act') {
      const acts = unit.abilities.map((a) => ({
        text: `${a.name} ${a.mp}MP`,
        dim: a.mp > (unit.mp ?? 0),
        action: () => ({ kind: 'ability', ability: a, target: null }),
      }));
      acts.unshift({ text: 'Attack', dim: false, action: () => ({ kind: 'attack', target: null }) });
      const items = ownedConsumables().map((i) => ({
        text: `${i.name} x${getState().inventory.items[i.id]}`,
        dim: false,
        action: () => ({ kind: 'item', item: i, target: null }),
      }));
      return [...acts, ...items];
    }
    if (m === 'move') {
      // shortcut: b.grid is not provided by the engine yet; Move draws dimmed and does nothing.
      return b.grid ? moveRange(b.grid, unit).map((t) => ({ text: `Move to ${t.x},${t.y}`, dim: false, tile: t })) : [];
    }
    if (m === 'status') {
      return [
        { text: `HP ${unit.hp}/${unit.maxHp}`, dim: false },
        { text: `MP ${unit.mp}/${unit.maxMp}`, dim: false },
        { text: `Job ${unit.job}`, dim: false },
        { text: `CT ${unit.ct ?? 0}`, dim: false },
      ];
    }
    return MAIN.map((t) => ({ text: t, dim: false }));
  }

  function redraw() {
    const rows = list.length;
    const none = mode === 'target' && rows === 0;
    const shown = Math.min(rows, MAX_ROWS);
    const h = ROW_Y0 + shown * ROW_H + PAD + KEYS_H;
    canvas.width = 160 * S; canvas.height = h * S;
    canvas.style.width = `${160 * S}px`;
    canvas.style.height = `${h * S}px`;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    frame(g, 0, 0, 160, h, mode === 'main' ? unit.name || 'Unit' : modeLabel(), 'panel');
    scroll = Math.max(0, Math.min(scroll, Math.max(0, rows - MAX_ROWS)));
    if (none) {
      drawText(g, 'No target', 20 * S, ROW_Y0 * S, { colour: PALETTE['stone-mid'], scale: 1 });
      drawKeys(g, ROW_Y0);
      return;
    }
    for (let i = scroll; i < scroll + shown; i++) {
      const e = list[i];
      const y = (ROW_Y0 + (i - scroll) * ROW_H) * S;
      drawText(g, e.text, 20 * S, y, { colour: e.dim ? PALETTE['stone-mid'] : PALETTE.paper, scale: 1 });
      if (cursor === i) drawCursor(g, 4 * S, y);
    }
    drawKeys(g, ROW_Y0 + shown * ROW_H);
  }

  function drawKeys(g, y) {
    // bone keeps the hint quieter than PALETTE.paper entries yet clears 7:1 on ink (#241c2c).
    drawText(g, KEYS, 6 * S, (y + 2) * S, { colour: PALETTE.bone, scale: 1, shadow: false });
  }

  function modeLabel() {
    if (mode === 'act') return 'Act';
    if (mode === 'move') return 'Move';
    if (mode === 'status') return 'Status';
    if (mode === 'wait') return 'Wait';
    return 'Act';
  }

  function targets() {
    const living = b.units.filter((u) => u !== unit && u.hp > 0);
    const enemies = living.filter((u) => (u.team || u.side) !== 'player');
    const allies = living.filter((u) => (u.team || u.side) === 'player');
    const order = pending.kind === 'attack' ? [...enemies, ...allies] : [...allies, ...enemies];
    const rng = pending.kind === 'attack'
      ? { min: unit.rngMin ?? 1, max: unit.rngMax ?? 1 }
      : pending.kind === 'ability'
        ? { min: pending.ability.rngMin ?? 1, max: pending.ability.rngMax ?? 1 }
        : { min: 1, max: 1 };
    return order.filter((u) => {
      const d = Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y);
      return d >= rng.min && d <= rng.max;
    });
  }

  function enter(m) {
    mode = m; cursor = 0; scroll = 0; facingIdx = 2;
    if (m === 'target') list = targets();
    else list = entries(m);
    redraw();
  }

  function draw() { redraw(); }

  function moveCursor(dy) {
    if (mode === 'wait' || mode === 'target') return;
    if (!list.length) return;
    cursor = (cursor + dy + list.length) % list.length;
    if (cursor < scroll) scroll = cursor;
    if (cursor >= scroll + MAX_ROWS) scroll = cursor - MAX_ROWS + 1;
    redraw();
  }

  function confirm() {
    if (mode === 'wait') {
      done({ kind: 'wait', facing: DIRS[facingIdx] });
      return;
    }
    const e = list[cursor];
    if (!e || e.dim) return;
    if (mode === 'main') {
      if (e.text === 'Act') enter('act');
      else if (e.text === 'Status') enter('status');
      else if (e.text === 'Move') done({ kind: 'move' });
      else if (e.text === 'Wait') { mode = 'wait'; drawFacing(); return; }
      return;
    }
    if (mode === 'act') {
      if (e.action) { pending = e.action(); done(pending); }
      return;
    }
    if (mode === 'move' && e.tile) { done({ kind: 'move', to: e.tile }); return; }
    if (mode === 'target') {
      const t = list[cursor];
      if (!t) return;
      pending.target = t;
      done(pending);
    }
  }

  let pending = null;

  function cancel() {
    if (mode === 'main') return;
    if (mode === 'status' || mode === 'move' || mode === 'wait') enter('main');
    else if (mode === 'act') enter('main');
    else if (mode === 'target') enter('act');
  }

  function done(action) {
    canvas.style.display = 'none';
    const r = resolve; resolve = null;
    if (r) r(action);
  }

  function key(name) {
    if (!b || canvas.style.display === 'none') return;
    if (mode === 'wait') {
      if (name === 'left') { facingIdx = (facingIdx + 3) % 4; drawFacing(); return; }
      if (name === 'right') { facingIdx = (facingIdx + 1) % 4; drawFacing(); return; }
    }
    if (name === 'up') moveCursor(-1);
    else if (name === 'down') moveCursor(1);
    else if (name === 'confirm') confirm();
    else if (name === 'cancel') cancel();
  }

  // Mouse: hover selects, left click confirms, right click is Esc.
  const offMouse = bindMenuMouse(canvas, {
    itemsAt: (px, py) => {
      const items = [];
      const shown = Math.min(list.length, MAX_ROWS);
      for (let i = scroll; i < scroll + shown; i++) {
        const y = ROW_Y0 + (i - scroll) * ROW_H;
        const it = { t: i, x: 4 * S, y: y * S, w: (160 - 8) * S, h: ROW_H * S };
        if (px >= it.x && px <= it.x + it.w && py >= it.y && py <= it.y + it.h) items.push(it);
      }
      return items;
    },
    onPick: (t, click) => {
      cursor = t; redraw();
      if (click) confirm();
    },
    onCancel: () => cancel(),
  });

  function drawFacing() {
    const rows = 1;
    const h = ROW_Y0 + rows * ROW_H + PAD + KEYS_H;
    canvas.width = 160 * S; canvas.height = h * S;
    canvas.style.width = `${160 * S}px`;
    canvas.style.height = `${h * S}px`;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    frame(g, 0, 0, 160, h, 'Wait: face', 'panel');
    drawText(g, DIRS[facingIdx], 20 * S, ROW_Y0 * S, { colour: PALETTE.paper, scale: 1 });
    drawCursor(g, 4 * S, ROW_Y0 * S);
    drawKeys(g, ROW_Y0 + rows * ROW_H);
  }

  return {
    show(bb, u) {
      b = bb; unit = u; mode = 'main'; cursor = 0; scroll = 0;
      list = entries('main');
      canvas.style.display = 'block';
      redraw();
      return new Promise((r) => { resolve = r; });
    },
    key,
    dispose() { offMouse(); canvas.remove(); },
  };
}