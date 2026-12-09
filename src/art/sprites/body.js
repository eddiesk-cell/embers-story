import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §3 jobs. Cloth trio [dark, mid, light] per job table. Hair: 3 tones [dark, mid, light].
const JOBS = {
  ashblade: {
    cloth: [PALETTE['cloth-navy'], PALETTE.blue, PALETTE['blue-light']],
    skin: PALETTE['skin-l2'],
    hair: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']],
    trim: PALETTE['stone-light'],
    extra: 'cape',
    hairStyle: 'fringe',
  },
  longshot: {
    cloth: [PALETTE['cloth-green'], PALETTE.teal, PALETTE['teal-light']],
    skin: PALETTE['skin-l2'],
    hair: [PALETTE['wood-dark'], PALETTE['wood-mid'], PALETTE['wood-light']],
    trim: PALETTE['wood-mid'],
    extra: 'quiver',
    hairStyle: 'tied-back',
  },
  hearthkeeper: {
    cloth: [PALETTE['gold-light'], PALETTE.holy, PALETTE.paper],
    skin: PALETTE['skin-l2'],
    hair: [PALETTE['wood-mid'], PALETTE['wood-light'], PALETTE.paper],
    trim: PALETTE.gold,
    extra: 'cape1',
    hairStyle: 'side-part',
  },
  emberwright: {
    cloth: [PALETTE['cloth-plum'], PALETTE.purple, PALETTE['purple-light']],
    skin: PALETTE['skin-l2'],
    hair: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']],
    trim: PALETTE['lava-mid'],
    extra: 'none',
    hairStyle: 'long',
  },
  silkcut: {
    cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']],
    skin: PALETTE['skin-l3'],
    hair: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']],
    trim: PALETTE.red,
    extra: 'lowhood',
    hairStyle: 'short-crop',
  },
};

// ART §4: front 3/4 and back 3/4 are drawn; left/right are scale(-1,1) mirrors.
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

// 1 px #16101c outline around a rect, then fill.
function box(g, x, y, w, h, fill) {
  px(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  px(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  px(g, x - 1, y, 1, h, PALETTE.black);
  px(g, x + w, y, 1, h, PALETTE.black);
  px(g, x, y, w, h, fill);
}

// Outline-only rect (no fill).
function outline(g, x, y, w, h) {
  px(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  px(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  px(g, x - 1, y, 1, h, PALETTE.black);
  px(g, x + w, y, 1, h, PALETTE.black);
}

// Head 10x10 at (11,5). Hair drawn as a shape over the head, 3 tones.
// Hair styles: fringe, side-part, tied-back, short-crop, long.
function drawHair(g, j, back) {
  const [hdark, hmid, hlight] = j.hair;
  const x = 11, y = 5, w = 10, h = 10;

  if (back) {
    // Back of head: hair covers most of the head, distinct per style
    box(g, x, y, w, h, hmid);
    // Light column from top-left
    px(g, x, y, 1, h, hlight);
    px(g, x + 1, y, w - 2, 1, hlight);

    switch (j.hairStyle) {
      case 'fringe': // full coverage, fringe hangs at back of neck
        px(g, x + 2, y + 6, 6, 1, hdark); // fringe line at back
        px(g, x + 3, y + 7, 4, 2, hdark); // fringe hangs
        break;
      case 'side-part': // part line on the right side
        px(g, x + 7, y, 1, 5, hdark); // part line
        px(g, x + 8, y + 1, 1, 4, hlight); // lighter side
        break;
      case 'tied-back': // hair gathered at back, knot visible
        box(g, x + 3, y + 6, 4, 4, hdark); // knot at nape
        px(g, x + 4, y + 7, 2, 2, hmid); // knot highlight
        break;
      case 'short-crop': // close to head, minimal shape
        px(g, x + 1, y + 1, w - 2, 2, hdark); // crop shadow at top
        break;
      case 'long': // long hair falling past shoulders
        px(g, x - 1, y + 4, 1, 10, hmid); // left strand
        px(g, x + 10, y + 4, 1, 10, hmid); // right strand
        px(g, x, y + 4, 1, 8, hlight); // light edge left
        px(g, x + 9, y + 4, 1, 8, darken(hmid)); // dark edge right
        px(g, x + 1, y + 8, w - 2, 3, hmid); // hair mass at bottom
        break;
    }
    return;
  }

  // Front: hair on top of head, style-specific
  // Base hair cap (all styles get a base layer)
  px(g, x, y, w, 3, hmid);
  px(g, x, y, 1, 3, hlight); // light from top-left
  px(g, x + 1, y, w - 2, 1, hlight);

  switch (j.hairStyle) {
    case 'fringe': // straight fringe across forehead
      px(g, x, y + 2, w, 2, hdark); // fringe hangs over forehead
      px(g, x + 1, y + 2, w - 2, 1, hmid); // fringe highlight
      break;
      break;
    case 'side-part': // parted to the left, more hair on right
      px(g, x + 5, y, 1, 3, hdark); // part line
      px(g, x + 6, y, 4, 2, hmid); // heavier side
      px(g, x + 6, y, 4, 1, hlight); // light on heavier side
      break;
    case 'tied-back': // slicked back, no fringe
      px(g, x + 2, y, 6, 1, hdark); // slicked line
      px(g, x + 1, y + 1, 8, 1, hmid); // mid tone
      break;
    case 'short-crop': // very short, minimal
      px(g, x + 1, y, w - 2, 2, hdark); // crop
      px(g, x + 2, y, w - 4, 1, hmid); // slight texture
      break;
    case 'long': // long with face-framing strands
      px(g, x - 1, y + 2, 1, 6, hmid); // left strand framing face
      px(g, x + 10, y + 2, 1, 6, hmid); // right strand
      px(g, x, y + 2, 1, 4, hlight); // light edge
      break;
  }
}

function drawHead(g, j, back, blink) {
  const x = 11, y = 5, w = 10, h = 10;

  if (back) {
    // Back of head: skin hidden by hair, just outline
    outline(g, x, y, w, h);
    drawHair(g, j, true);
    return;
  }

  // Front: face with 3-tone skin shading
  box(g, x, y, w, h, j.skin);
  // Light column from top-left
  px(g, x, y, 1, h, lighten(j.skin));
  px(g, x + 1, y, 2, 3, lighten(j.skin));
  // Dark column from top-right
  px(g, x + w - 1, y + 1, 1, h - 1, darken(j.skin));
  px(g, x + w - 2, y + 1, 1, h - 2, darken(j.skin));

  // 1 px dark under the chin
  px(g, x + 2, y + h - 1, w - 4, 1, darken(j.skin));

  // Eyes: 1 px ink dots (or line when blinking)
  if (blink) {
    px(g, x + 2, y + 5, 2, 1, PALETTE.ink);
    px(g, x + 6, y + 5, 2, 1, PALETTE.ink);
  } else {
    px(g, x + 2, y + 4, 1, 1, PALETTE.ink);
    px(g, x + 7, y + 4, 1, 1, PALETTE.ink);
  }

  // Hair over the face
  drawHair(g, j, false);
}

// Body 12x14 (x10..21, y15..28) + arms 2 px at the sides with hands.
// 3-tone cloth shading: light left, dark right.
function drawBody(g, j, view) {
  const [dark, mid, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0; // front 3/4: far shoulder narrower

  box(g, x + narrow, y, w - narrow, h, mid);
  // Light column from top-left
  px(g, x + narrow, y, 1, h, light);
  px(g, x + narrow + 1, y, 2, 4, light);
  // Dark column from top-right
  px(g, x + w - 1, y + 1, 1, h - 2, darken(mid));
  px(g, x + w - 2, y + 2, 1, h - 4, darken(mid));
  // 1 px dark under the belt line
  px(g, x + 1, y + 10, w - 2, 1, darken(mid));
  // Belt itself
  px(g, x + 1, y + 9, w - 2, 1, dark);

  // arms: 2 px wide at the sides, with 2 px hands
  const armY = y + 1;
  if (view === VIEWS.front) {
    // Near arm (right side) — wider shoulder
    box(g, x + w, armY, 2, 9, mid);
    px(g, x + w, armY, 1, 9, light); // light edge
    px(g, x + w + 1, armY + 1, 1, 7, darken(mid)); // dark edge
    px(g, x + w, armY + 9, 2, 2, j.skin); // hand
    // Far arm (left side) — narrower shoulder
    box(g, x - 1, armY + 1, 2, 8, darken(mid));
    px(g, x - 1, armY + 9, 2, 2, j.skin); // hand
  } else {
    // Back view: both arms equal width
    box(g, x + w, armY, 2, 9, mid);
    px(g, x + w, armY, 1, 9, light);
    px(g, x + w, armY + 9, 2, 2, j.skin);
    box(g, x - 2, armY, 2, 9, mid);
    px(g, x - 2, armY, 1, 9, light);
    px(g, x - 2, armY + 9, 2, 2, j.skin);
  }
}

// Legs 2 px wide each + boots. 3-tone shading per leg.
function drawLegs(g, j) {
  const [dark, mid] = j.cloth;
  const y = 29, h = 13;

  // Left leg
  box(g, 12, y, 2, h, mid);
  px(g, 12, y, 1, h, lighten(mid)); // light from top-left
  px(g, 13, y + 1, 1, h - 2, darken(mid)); // dark right edge

  // Right leg
  box(g, 17, y, 2, h, mid);
  px(g, 17, y, 1, h, lighten(mid));
  px(g, 18, y + 1, 1, h - 2, darken(mid));

  // Boots
  box(g, 11, y + h, 3, 2, PALETTE['wood-dark']);
  px(g, 11, y + h, 1, 2, PALETTE['wood-mid']); // boot light edge
  box(g, 17, y + h, 3, 2, PALETTE['wood-dark']);
  px(g, 17, y + h, 1, 2, PALETTE['wood-mid']);
}

// Job extras: layers 1-4 only (no weapons — layer 5 is weapons.js).
function drawExtras(g, j, view) {
  const back = view === VIEWS.back;
  switch (j.extra) {
    case 'cape': // 2 px cape behind body
      px(g, 8, 16, 2, 16, darken(j.cloth[0]));
      px(g, 22, 16, 2, 16, back ? darken(j.cloth[0]) : j.cloth[0]);
      break;
    case 'cape1': // 1 px shoulder cape
      px(g, 9, 15, 1, 8, j.trim);
      px(g, 22, 15, 1, 8, j.trim);
      break;
    case 'quiver': // 6x8 box on the back with 3 fletchings
      if (back) {
        box(g, 13, 17, 6, 8, PALETTE['wood-mid']);
        px(g, 13, 17, 1, 8, PALETTE['wood-light']); // light edge
        px(g, 14, 14, 1, 3, PALETTE.paper); // fletchings
        px(g, 16, 13, 1, 4, PALETTE.paper);
        px(g, 18, 14, 1, 3, PALETTE.paper);
      }
      break;
    case 'lowhood': // low hood over face with 2 px gold-light eye slit + red scarf
      if (back) {
        box(g, 10, 4, 12, 7, darken(j.cloth[0]));
        px(g, 11, 4, 10, 1, j.cloth[1]);
      } else {
        box(g, 10, 4, 12, 6, darken(j.cloth[0]));
        px(g, 11, 5, 10, 2, j.cloth[0]);
        px(g, 13, 9, 2, 2, PALETTE['gold-light']); // eye slit
        px(g, 17, 9, 2, 2, PALETTE['gold-light']);
        px(g, 10, 15, 12, 2, PALETTE.red); // scarf
      }
      break;
  }
  if (back && (j.extra === 'cape' || j.extra === 'cape1')) {
    px(g, 9, 15, 14, 1, darken(j.cloth[0]));
  }
}

function render(jobId, view) {
  const j = JOBS[jobId] || JOBS.ashblade;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // layer 1-4 paper-doll: legs, extras, body, head+hair
  drawLegs(g, j);
  drawExtras(g, j, view);
  drawBody(g, j, view);
  drawHead(g, j, view === VIEWS.back, false);

  // front 3/4 is the drawn view; left/right are mirrors (ART §4)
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

export function bodyPart(job, dir, frame) {
  const f = (frame | 0) % 4;
  const baseView = MIRROR[dir] ? (MIRROR[dir] === 'back' ? VIEWS.back : VIEWS.front) : (VIEWS[dir] ?? 0);
  const key = `${job}|${baseView}|${f}`;
  if (!cache.has(key)) {
    // idle bob 1 px on frames 2-3; blink on frame 3 (ART §4 idle row)
    const c = render(job, baseView);
    if (f === 2 || f === 3) {
      const shifted = document.createElement('canvas');
      shifted.width = W; shifted.height = H;
      shifted.getContext('2d').drawImage(c, 0, 1);
      c.getContext('2d').clearRect(0, 0, W, H);
      c.getContext('2d').drawImage(shifted, 0, 0);
    }
    if (f === 3) {
      // blink: replace 1 px eye dots with 1 px line
      const g = c.getContext('2d');
      g.fillStyle = PALETTE.ink;
      g.fillRect(13, 9, 2, 1);
      g.fillRect(18, 9, 2, 1);
    }
    cache.set(key, c);
  }
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d').drawImage(cache.get(key), 0, 0);
  return out.getContext('2d').getImageData(0, 0, W, H);
}