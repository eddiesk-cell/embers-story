import { PALETTE } from '../palette.js';

const W = 32, H = 48;

const JOBS = {
  ashblade: { cloth: [PALETTE['cloth-navy'], PALETTE.blue, PALETTE['blue-light']], trim: PALETTE['stone-light'], armor: 'guard', helm: 'iron' },
  longshot: { cloth: [PALETTE['cloth-green'], PALETTE.teal, PALETTE['teal-light']], trim: PALETTE['wood-mid'], armor: 'leather', helm: 'leather' },
  hearthkeeper: { cloth: [PALETTE['gold-light'], PALETTE.holy, PALETTE.paper], trim: PALETTE.gold, armor: 'cloth', helm: 'cowl' },
  emberwright: { cloth: [PALETTE['cloth-plum'], PALETTE.purple, PALETTE['purple-light']], trim: PALETTE['lava-mid'], armor: 'cloth', helm: 'cowl' },
  silkcut: { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']], trim: PALETTE.red, armor: 'leather', helm: 'leather' },
};

const VIEWS = { front: 0, back: 1, left: 2, right: 3 };
const MIRROR = { right: 'front', left: 'back' };

const cache = new Map();

function adjust(color, f) {
  const key = color + '|' + f;
  if (cache.has(key)) return cache.get(key);
  const n = parseInt(color.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  const out = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  cache.set(key, out);
  return out;
}

const lighten = (c) => adjust(c, 1.35);
const darken = (c) => adjust(c, 0.6);

function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function box(g, x, y, w, h, fill) {
  px(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  px(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  px(g, x - 1, y, 1, h, PALETTE.black);
  px(g, x + w, y, 1, h, PALETTE.black);
  px(g, x, y, w, h, fill);
}

function drawArmor(g, j, type, view) {
  const [dark, light, third] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const back = view === VIEWS.back;
  const narrow = view === VIEWS.front ? 1 : 0;

  switch (type) {
    case 'cloth':
      box(g, x + narrow, y, w - narrow, h, dark);
      px(g, x + narrow, y, 1, h, lighten(dark));
      px(g, x + 3, y + 1, w - 5, 3, light);
      break;
    case 'leather':
      box(g, x + narrow, y, w - narrow, h, darken(third));
      px(g, x + narrow, y, 1, h, lighten(third));
      px(g, x + 2, y + 2, w - 4, 2, third);
      break;
    case 'guard':
      box(g, x + narrow, y, w - narrow, h, lighten(j.trim));
      px(g, x + narrow, y, 1, h, lighten(j.trim));
      px(g, x + 2, y + 1, w - 4, 4, j.trim);
      px(g, x + 1, y + 10, w - 2, 2, darken(j.trim));
      break;
  }
}

function drawHelm(g, j, type, view) {
  if (view === VIEWS.back) return;
  const x = 10, y = 4, w = 12, h = 10;

  switch (type) {
    case 'iron':
      px(g, x, y, w, 6, lighten(PALETTE['stone-light']));
      px(g, x + 1, y + 1, w - 2, 1, lighten(PALETTE['stone-light']));
      px(g, x + 3, y + 5, 6, 1, PALETTE.black);
      break;
    case 'leather':
      px(g, x, y, w, 5, PALETTE['wood-mid']);
      px(g, x + 1, y + 1, w - 2, 1, PALETTE['wood-light']);
      break;
    case 'cowl':
      px(g, x, y, w, 6, darken(j.cloth[0]));
      px(g, x + 1, y + 1, w - 2, 1, lighten(j.cloth[1]));
      px(g, x + 3, y + 5, 6, 2, darken(j.cloth[0]));
      break;
  }
}

function render(jobId, slot, view) {
  const j = JOBS[jobId] || JOBS.ashblade;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  if (slot === 'armor') {
    drawArmor(g, j, j.armor, view);
  } else if (slot === 'helm') {
    drawHelm(g, j, j.helm, view);
  }

  if (view === VIEWS.left || view === VIEWS.right) {
    const src = document.createElement('canvas');
    src.width = W; src.height = H;
    src.getContext('2d').drawImage(c, 0, 0);
    g.save();
    g.scale(-1, 1);
    g.drawImage(src, -W, 0);
    g.restore();
  }
  return c;
}

export function clothesPart(slot, job, dir, frame) {
  const f = (frame | 0) % 4;
  const baseView = MIRROR[dir] ? (MIRROR[dir] === 'back' ? VIEWS.back : VIEWS.front) : (VIEWS[dir] ?? 0);
  const key = `${slot}|${job}|${baseView}|${f}`;
  if (!cache.has(key)) {
    const c = render(job, slot, baseView);
    cache.set(key, c);
  }
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d').drawImage(cache.get(key), 0, 0);
  return out.getContext('2d').getImageData(0, 0, W, H);
}