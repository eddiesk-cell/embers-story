import { PALETTE } from '../palette.js';

const W = 32, H = 48;

const JOBS = {
  ashblade: { cloth: [PALETTE['cloth-navy'], PALETTE.blue, PALETTE['blue-light']], steel: PALETTE['stone-light'] },
  longshot: { cloth: [PALETTE['cloth-green'], PALETTE.teal, PALETTE['teal-light']], leather: PALETTE['wood-mid'] },
  hearthkeeper: { cloth: [PALETTE['gold-light'], PALETTE.holy, PALETTE.paper], gold: PALETTE.gold },
  emberwright: { cloth: [PALETTE['cloth-plum'], PALETTE.purple, PALETTE['purple-light']], trim: PALETTE['lava-mid'] },
  silkcut: { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']], red: PALETTE.red },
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
  px(g, x, y, 1, h, lighten(fill));
  px(g, x + w - 1, y + 1, 1, h - 2, darken(fill));
}

function drawBodySilhouette(g) {
  px(g, 11, 5, 10, 10, PALETTE['stone-mid']);
  px(g, 10, 15, 12, 14, PALETTE['stone-mid']);
  px(g, 8, 16, 2, 9, PALETTE['stone-mid']);
  px(g, 22, 16, 2, 9, PALETTE['stone-mid']);
  px(g, 12, 29, 2, 13, PALETTE['stone-mid']);
  px(g, 17, 29, 2, 13, PALETTE['stone-mid']);
}

// Ashblade: helmet y2-9 x10-21, 1 px visor slit y8, shoulder plates, 2 px cape
function drawAshbladeOutfit(g, j, view, back) {
  const [dark] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0;

  box(g, x - 2 + narrow, y - 1, w + 4 - narrow, 4, j.steel);
  box(g, x + narrow, y + 3, w - narrow, h - 3, dark);

  if (back) {
    px(g, 8, 16, 2, 16, darken(dark));
    px(g, 22, 16, 2, 16, darken(dark));
  }
}

function drawAshbladeHelm(g, j, view) {
  const back = view === VIEWS.back;
  box(g, 10, 2, 12, 8, j.steel);
  if (!back) {
    px(g, 13, 8, 6, 1, PALETTE.black);
  }
}

// Longshot: hood wraps head x9-22 y3-15, open over face x12-19 y8-14
function drawLongshotOutfit(g, j, view, back) {
  const [dark, mid] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0;

  box(g, x + narrow, y, w - narrow, h, dark);

  // Hood wraps head: x9-22 y3-15, open over face x12-19 y8-14
  if (back) {
    box(g, 9, 3, 14, 12, darken(dark));
  } else {
    // Hood sides and top, open face
    box(g, 9, 3, 3, 12, darken(dark)); // left side
    box(g, 20, 3, 3, 12, darken(dark)); // right side
    px(g, 9, 3, 14, 5, darken(dark)); // top
    // Face opening x12-19 y8-14
    px(g, 12, 8, 8, 7, PALETTE['stone-mid']);
  }

  // Quiver on back with fletchings
  if (back) {
    box(g, 13, 17, 6, 8, j.leather);
    px(g, 14, 13, 1, 4, PALETTE.paper);
    px(g, 16, 12, 1, 5, PALETTE.paper);
    px(g, 18, 13, 1, 4, PALETTE.paper);
  }
}

// Hearthkeeper: robe to y42 with gold trim, hood DOWN with 2 px roll at neck
function drawHearthkeeperOutfit(g, j, view, back) {
  const [light, holy, paper] = j.cloth;
  const x = 10, y = 15, w = 12, h = 27;

  box(g, x, y, w, h, holy);
  px(g, x, y + h - 2, w, 2, j.gold);
  px(g, 11, 14, 10, 2, darken(holy));
}

// Emberwright: robe to y42 with lava-mid hem, hat triangle 8x10 on 12 px brim at y4
function drawEmberwrightOutfit(g, j, view, back) {
  const [dark] = j.cloth;
  const x = 10, y = 15, w = 12, h = 27;

  box(g, x, y, w, h, dark);
  px(g, x, y + h - 2, w, 2, j.trim);
}

function drawEmberwrightHelm(g, j, view) {
  // Hat: triangle 8 wide x 10 tall, tip clipped at y0, 12 px brim at y4
  // Triangle from y0 (tip, 8 px wide) to y-5 (above frame, clipped)
  // But tip above frame is fine if clipped at y0, so draw tip at y0 and triangle below
  // Actually: triangle 8 wide at top (y0), 10 tall means tip at y-10 clipped to y0
  // Let's draw: brim at y4 (12 px wide), triangle above from y4 up to y-6 (clipped at y0)
  // Triangle: 8 wide at brim, narrows to point
  const half = 4;
  for (let r = 0; r < 10; r++) {
    const y = 4 - r;
    if (y < 0) continue; // clip at frame top
    const h = Math.max(1, Math.round((r / 9) * half));
    px(g, 16 - h, y, h * 2, 1, r % 3 === 0 ? lighten(j.cloth[1]) : j.cloth[1]);
  }
  // 12 px brim at y4
  box(g, 10, 4, 12, 2, darken(j.cloth[1]));
}

// Silkcut: low hood y3-11 with 2 px gold-light eye slit at y9, short cape, red scarf
function drawSilkcutOutfit(g, j, view, back) {
  const [ink, slate, stone] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0;

  box(g, x + narrow, y, w - narrow, h, stone);
  px(g, x + narrow, y, w - narrow, 2, j.red);

  if (!back) {
    px(g, 9, y, 1, 6, darken(ink));
    px(g, 22, y, 1, 6, darken(ink));
  }
}

function drawSilkcutHelm(g, j, view) {
  const back = view === VIEWS.back;
  // Low hood y3-11
  if (back) {
    box(g, 9, 3, 14, 8, darken(j.cloth[0]));
  } else {
    box(g, 9, 3, 14, 6, darken(j.cloth[0]));
    // 2 px gold-light eye slit at y9
    px(g, 13, 9, 2, 2, PALETTE['gold-light']);
    px(g, 17, 9, 2, 2, PALETTE['gold-light']);
  }
}

function render(jobId, slot, view, frame) {
  const j = JOBS[jobId] || JOBS.ashblade;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  if (slot === 'body') {
    drawBodySilhouette(g);
    return c;
  }

  const bob = (frame === 2 || frame === 3) ? 1 : 0;

  if (slot === 'armor') {
    g.save();
    g.translate(0, bob);
    const back = view === VIEWS.back;
    switch (jobId) {
      case 'ashblade': drawAshbladeOutfit(g, j, view, back); break;
      case 'longshot': drawLongshotOutfit(g, j, view, back); break;
      case 'hearthkeeper': drawHearthkeeperOutfit(g, j, view, back); break;
      case 'emberwright': drawEmberwrightOutfit(g, j, view, back); break;
      case 'silkcut': drawSilkcutOutfit(g, j, view, back); break;
    }
    g.restore();
  } else if (slot === 'helm') {
    g.save();
    g.translate(0, bob);
    switch (jobId) {
      case 'ashblade': drawAshbladeHelm(g, j, view); break;
      case 'longshot': break;
      case 'hearthkeeper': break;
      case 'emberwright': drawEmberwrightHelm(g, j, view); break;
      case 'silkcut': drawSilkcutHelm(g, j, view); break;
    }
    g.restore();
  }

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