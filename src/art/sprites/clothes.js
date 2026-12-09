import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §3 job table: cloth trio, silhouette extras per job
const JOBS = {
  ashblade: { cloth: [PALETTE['cloth-navy'], PALETTE.blue, PALETTE['blue-light']], steel: PALETTE['stone-light'], extra: 'cape' },
  longshot: { cloth: [PALETTE['cloth-green'], PALETTE.teal, PALETTE['teal-light']], leather: PALETTE['wood-mid'], extra: 'quiver' },
  hearthkeeper: { cloth: [PALETTE['gold-light'], PALETTE.holy, PALETTE.paper], gold: PALETTE.gold, extra: 'robe' },
  emberwright: { cloth: [PALETTE['cloth-plum'], PALETTE.purple, PALETTE['purple-light']], trim: PALETTE['lava-mid'], extra: 'hat' },
  silkcut: { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']], red: PALETTE.red, extra: 'lowhood' },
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

// 1 px outline always, then fill with 4-tone shading (top-left light)
function box(g, x, y, w, h, fill, shade) {
  px(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  px(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  px(g, x - 1, y, 1, h, PALETTE.black);
  px(g, x + w, y, 1, h, PALETTE.black);
  px(g, x, y, w, h, fill);
  // 4 tones: light strip on top-left, dark on bottom-right
  if (shade) {
    px(g, x, y, 1, h, lighten(shade));
    px(g, x + w - 1, y + 1, 1, h - 1, darken(shade));
  }
}

function drawAshbladeOutfit(g, j, view) {
  const [dark, mid, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const back = view === VIEWS.back;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Broad shoulder plate (steel over cloth)
  box(g, x + narrow, y, w - narrow, 4, j.steel, j.steel);
  // Cloth underneath
  box(g, x + narrow, y + 4, w - narrow, h - 4, dark, dark);
  // Cape 2 px
  const capeY = back ? 16 : 16;
  px(g, 8, capeY, 2, 14, darken(dark));
  px(g, 22, capeY, 2, 14, back ? darken(dark) : dark);
}

function drawAshbladeHelm(g, j, view) {
  if (view === VIEWS.back) return;
  // Helmet with 1 px visor slit
  px(g, 10, 4, 12, 6, j.steel);
  px(g, 11, 5, 10, 1, lighten(j.steel));
  px(g, 13, 8, 6, 1, PALETTE.black);
}

function drawLongshotOutfit(g, j, view) {
  const [dark, mid, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const back = view === VIEWS.back;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Slim tunic
  box(g, x + narrow, y, w - narrow, h, dark, dark);
  px(g, x + narrow, y, 1, h, lighten(dark));
  px(g, x + 3, y + 1, w - 5, 3, mid);

  // Hood (back only shows full hood)
  if (back) {
    px(g, 10, 4, 12, 7, darken(dark));
    px(g, 11, 5, 10, 1, mid);
  } else {
    // Hood front (slim, not covering face)
    px(g, 10, 4, 12, 4, darken(dark));
    px(g, 11, 4, 10, 1, mid);
  }

  // Quiver box 6x8 on back with 3 fletchings
  if (back) {
    px(g, 13, 17, 6, 8, j.leather);
    px(g, 13, 17, 6, 1, lighten(j.leather));
    px(g, 14, 14, 1, 3, PALETTE.paper);
    px(g, 16, 13, 1, 4, PALETTE.paper);
    px(g, 18, 14, 1, 3, PALETTE.paper);
  }
}

function drawHearthkeeperOutfit(g, j, view) {
  const [light, holy, paper] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const back = view === VIEWS.back;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Light robe to ankles
  box(g, x + narrow, y, w - narrow, h, holy, holy);
  px(g, x + narrow, y, 1, h, lighten(holy));
  px(g, x + 3, y + 1, w - 5, 3, paper);

  // 1 px shoulder cape
  px(g, 9, y, 1, 8, j.gold);
  px(g, 22, y, 1, 8, j.gold);

  // Hood down (front shows hood shape)
  if (!back) {
    px(g, 10, 4, 12, 3, darken(holy));
    px(g, 11, 4, 10, 1, lighten(paper));
  }
}

function drawEmberwrightOutfit(g, j, view) {
  const [dark, purple, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const back = view === VIEWS.back;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Robe
  box(g, x + narrow, y, w - narrow, h, dark, dark);
  px(g, x + narrow, y, 1, h, lighten(dark));
  px(g, x + 3, y + 1, w - 5, 3, purple);

  // Trim lava-mid/ember-glow
  px(g, x + narrow, y + h - 2, w - narrow, 1, j.trim);
}

function drawEmberwrightHelm(g, j, view) {
  if (view === VIEWS.back) return;
  // Pointed hat (triangle 8x10)
  for (let r = 0; r < 10; r++) {
    const half = Math.max(1, Math.round((r / 9) * 4));
    px(g, 16 - half, 15 - 10 + r, half * 2, 1, r % 3 === 0 ? lighten(j.cloth[1]) : j.cloth[1]);
  }
  px(g, 10, 14, 12, 1, darken(j.cloth[2]));
}

function drawSilkcutOutfit(g, j, view) {
  const [ink, slate, stone] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const back = view === VIEWS.back;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Leather jerkin
  box(g, x + narrow, y, w - narrow, h, darken(stone), stone);
  px(g, x + narrow, y, 1, h, lighten(stone));

  // Short cape
  px(g, 9, y, 1, 6, darken(ink));
  px(g, 22, y, 1, 6, darken(ink));

  // Red scarf
  px(g, x + narrow, y, w - narrow, 2, j.red);
}

function drawSilkcutHelm(g, j, view) {
  if (view === VIEWS.back) return;
  // Low hood with 2 px gold-light eye slit
  px(g, 10, 4, 12, 6, darken(j.cloth[0]));
  px(g, 11, 5, 10, 2, j.cloth[0]);
  px(g, 13, 9, 2, 2, PALETTE['gold-light']);
  px(g, 17, 9, 2, 2, PALETTE['gold-light']);
}

function drawBodySilhouette(g) {
  // Grey body for compositing reference
  const headX = 11, headY = 5, headW = 10, headH = 10;
  const bodyX = 10, bodyY = 15, bodyW = 12, bodyH = 14;

  px(g, headX, headY, headW, headH, PALETTE['stone-mid']);
  px(g, bodyX, bodyY, bodyW, bodyH, PALETTE['stone-mid']);
  // Arms 2 px each
  px(g, bodyX + bodyW, bodyY + 1, 2, 9, PALETTE['stone-mid']);
  px(g, bodyX - 2, bodyY + 1, 2, 9, PALETTE['stone-mid']);
  // Legs 2 px each
  px(g, 12, 29, 2, 13, PALETTE['stone-mid']);
  px(g, 17, 29, 2, 13, PALETTE['stone-mid']);
}

function render(jobId, slot, view, frame) {
  const j = JOBS[jobId] || JOBS.ashblade;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // Draw grey body silhouette first (so fit is visible)
  if (slot === 'body') {
    drawBodySilhouette(g);
    return c;
  }

  // Draw the outfit/helm layer
  const bob = (frame === 2 || frame === 3) ? 1 : 0;

  if (slot === 'armor') {
    g.save();
    g.translate(0, bob);
    switch (j.extra) {
      case 'cape': drawAshbladeOutfit(g, j, view); break;
      case 'quiver': drawLongshotOutfit(g, j, view); break;
      case 'robe': drawHearthkeeperOutfit(g, j, view); break;
      case 'hat': drawEmberwrightOutfit(g, j, view); break;
      case 'lowhood': drawSilkcutOutfit(g, j, view); break;
    }
    g.restore();
  } else if (slot === 'helm') {
    g.save();
    g.translate(0, bob);
    switch (j.extra) {
      case 'cape': drawAshbladeHelm(g, j, view); break;
      case 'quiver': break; // hood drawn in outfit
      case 'robe': break; // hood drawn in outfit
      case 'hat': drawEmberwrightHelm(g, j, view); break;
      case 'lowhood': drawSilkcutHelm(g, j, view); break;
    }
    g.restore();
  }

  // Mirror for left/right views
  if (view === VIEWS.left || view === VIEWS.right) {
    const src = document.createElement('canvas');
    src.width = W; src.height = H;
    src.getContext('2d').drawImage(c, 0, 0);
    g.clearRect(0, 0, W, H);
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
    const c = render(job, slot, baseView, f);
    cache.set(key, c);
  }
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d').drawImage(cache.get(key), 0, 0);
  return out.getContext('2d').getImageData(0, 0, W, H);
}