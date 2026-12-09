import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §3 job table. Cloth trio [dark, mid, light] matching body.js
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

// 1 px #16101c outline, then 4-tone fill (light left, dark right)
function box(g, x, y, w, h, fill) {
  px(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  px(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  px(g, x - 1, y, 1, h, PALETTE.black);
  px(g, x + w, y, 1, h, PALETTE.black);
  px(g, x, y, w, h, fill);
  // 4 tones: light column left, dark column right
  px(g, x, y, 1, h, lighten(fill));
  px(g, x + w - 1, y + 1, 1, h - 2, darken(fill));
}

// Body silhouette matching body.js exactly
function drawBodySilhouette(g) {
  // Head 10x10 at (11,5)
  px(g, 11, 5, 10, 10, PALETTE['stone-mid']);
  // Body 12x14 at (10,15)
  px(g, 10, 15, 12, 14, PALETTE['stone-mid']);
  // Arms 2 px at (8,16) and (22,16)
  px(g, 8, 16, 2, 9, PALETTE['stone-mid']);
  px(g, 22, 16, 2, 9, PALETTE['stone-mid']);
  // Legs from y29, 2 px each at (12,29) and (17,29)
  px(g, 12, 29, 2, 13, PALETTE['stone-mid']);
  px(g, 17, 29, 2, 13, PALETTE['stone-mid']);
}

// Ashblade: helmet y2-9 x10-21 with 1 px visor slit at y8, shoulder plates 2 px wider, 2 px cape
function drawAshbladeOutfit(g, j, view, back) {
  const [dark, mid, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Broad shoulder plates: 2 px wider each side
  box(g, x - 2 + narrow, y - 1, w + 4 - narrow, 4, j.steel);

  // Cloth torso underneath
  box(g, x + narrow, y + 3, w - narrow, h - 3, dark);

  // 2 px cape behind
  if (back) {
    px(g, 8, 16, 2, 16, darken(dark));
    px(g, 22, 16, 2, 16, darken(dark));
  }
}

function drawAshbladeHelm(g, j, view) {
  const back = view === VIEWS.back;
  // Helmet y2-9, x10-21
  box(g, 10, 2, 12, 8, j.steel);
  // 1 px visor slit at y8 (front only)
  if (!back) {
    px(g, 13, 8, 6, 1, PALETTE.black);
  }
}

// Longshot: slim tunic, hood framing face, 6x8 quiver on back with 3 fletchings
function drawLongshotOutfit(g, j, view, back) {
  const [dark, mid, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Slim tunic
  box(g, x + narrow, y, w - narrow, h, dark);

  // Hood y3-15 x9-22, open at front
  if (back) {
    box(g, 9, 3, 14, 12, darken(dark));
  } else {
    box(g, 9, 3, 14, 5, darken(dark));
    // Open at front - show face opening
    px(g, 12, 8, 8, 1, darken(dark));
  }

  // 6x8 quiver on back with 3 fletchings above shoulder
  if (back) {
    box(g, 13, 17, 6, 8, j.leather);
    px(g, 14, 13, 1, 4, PALETTE.paper);
    px(g, 16, 12, 1, 5, PALETTE.paper);
    px(g, 18, 13, 1, 4, PALETTE.paper);
  }
}

// Warden/Hearthkeeper: light robe to y42 with gold trim, hood DOWN with 2 px roll at neck
function drawHearthkeeperOutfit(g, j, view, back) {
  const [light, holy, paper] = j.cloth;
  const x = 10, y = 15, w = 12, h = 27; // extends to y42

  // Robe to y42
  box(g, x, y, w, h, holy);

  // Gold trim at hem
  px(g, x, y + h - 2, w, 2, j.gold);

  // Hood DOWN: 2 px roll at the neck
  px(g, 11, 14, 10, 2, darken(holy));
}

// Emberwright: robe to y42 with lava-mid hem, pointed hat triangle 8x10 above head + 12 px brim
function drawEmberwrightOutfit(g, j, view, back) {
  const [dark, purple, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 27; // extends to y42

  // Robe to y42
  box(g, x, y, w, h, dark);

  // Lava-mid hem
  px(g, x, y + h - 2, w, 2, j.trim);
}

function drawEmberwrightHelm(g, j, view) {
  // Pointed hat: triangle 8 wide x 10 tall above head (y-5 to y4), plus 12 px brim at y4
  // Draw triangle above head
  for (let r = 0; r < 10; r++) {
    const half = Math.max(1, Math.round((r / 9) * 4));
    px(g, 16 - half, r - 5, half * 2, 1, r % 3 === 0 ? lighten(j.cloth[1]) : j.cloth[1]);
  }
  // 12 px brim at y4
  box(g, 10, 4, 12, 2, darken(j.cloth[1]));
}

// Silkcut: low hood y3-11 with 2 px gold-light eye slit at y9, short cape, red scarf
function drawSilkcutOutfit(g, j, view, back) {
  const [ink, slate, stone] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0;

  // Leather jerkin
  box(g, x + narrow, y, w - narrow, h, stone);

  // Red scarf
  px(g, x + narrow, y, w - narrow, 2, j.red);

  // Short cape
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

  // Body row: grey silhouette only
  if (slot === 'body') {
    drawBodySilhouette(g);
    return c;
  }

  // Bob for idle frames 2-3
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
      case 'longshot': break; // hood in outfit
      case 'hearthkeeper': break; // hood roll in outfit
      case 'emberwright': drawEmberwrightHelm(g, j, view); break;
      case 'silkcut': drawSilkcutHelm(g, j, view); break;
    }
    g.restore();
  }

  // Mirror for left/right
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