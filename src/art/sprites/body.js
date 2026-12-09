import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §3 jobs (GDD ids). Cloth trio [dark, light, third] per job table.
const JOBS = {
  ashblade: { cloth: [PALETTE['cloth-navy'], PALETTE.blue, PALETTE['blue-light']], skin: PALETTE['skin-l2'], hair: PALETTE.ink, trim: PALETTE['stone-light'], extra: 'cape' },
  longshot: { cloth: [PALETTE['cloth-green'], PALETTE.teal, PALETTE['teal-light']], skin: PALETTE['skin-l2'], hair: PALETTE['wood-dark'], trim: PALETTE['wood-mid'], extra: 'quiver' },
  hearthkeeper: { cloth: [PALETTE['gold-light'], PALETTE.holy, PALETTE.paper], skin: PALETTE['skin-l2'], hair: PALETTE['wood-mid'], trim: PALETTE.gold, extra: 'cape1' },
  emberwright: { cloth: [PALETTE['cloth-plum'], PALETTE.purple, PALETTE['purple-light']], skin: PALETTE['skin-l2'], hair: PALETTE.ink, trim: PALETTE['lava-mid'], extra: 'hat' },
  silkcut: { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']], skin: PALETTE['skin-l3'], hair: PALETTE.ink, trim: PALETTE.red, extra: 'lowhood' },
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

function drawHead(g, j, back, blink) {
  const x = 11, y = 5, w = 10, h = 10; // head 10x10 max
  if (back) {
    box(g, x, y, w, h, j.hair);
    px(g, x + 1, y + 1, w - 2, 1, lighten(j.hair));
    return;
  }
  box(g, x, y, w, h, j.skin);
  px(g, x, y, 1, h, lighten(j.skin)); // light from top-left
  px(g, x + 1, y, w - 2, 1, lighten(j.hair)); // hair fringe
  if (blink) {
    px(g, x + 2, y + 5, 1, 1, PALETTE.ink);
    px(g, x + 7, y + 5, 1, 1, PALETTE.ink);
  } else {
    px(g, x + 2, y + 4, 1, 1, PALETTE.ink); // 1 px ink eye dots
    px(g, x + 7, y + 4, 1, 1, PALETTE.ink);
  }
  px(g, x + 4, y + 8, 2, 1, darken(j.skin));
}

// Body 12x14 (x10..21, y15..28) + arms 2 px at the sides with hands.
function drawBody(g, j, view) {
  const [dark, light] = j.cloth;
  const x = 10, y = 15, w = 12, h = 14;
  const narrow = view === VIEWS.front ? 1 : 0; // front 3/4: far shoulder narrower
  box(g, x + narrow, y, w - narrow, h, dark);
  px(g, x + narrow, y, 1, h, lighten(dark)); // top-left light edge
  px(g, x + 3, y + 1, w - 5, 3, light); // chest highlight
  px(g, x + 1, y + 10, w - 2, 1, darken(dark)); // belt

  // arms: 2 px wide at the sides, with 2 px hands
  const armY = y + 1;
  if (view === VIEWS.front) {
    box(g, x + w, armY, 2, 9, dark); // near arm (right)
    px(g, x + w, armY, 2, 1, lighten(dark));
    px(g, x + w, armY + 9, 2, 2, j.skin);
    box(g, x - 1, armY + 1, 2, 8, darken(dark)); // far arm, shorter (narrower shoulder)
    px(g, x - 1, armY + 9, 2, 2, j.skin);
  } else {
    box(g, x + w, armY, 2, 9, dark);
    px(g, x + w, armY, 2, 1, lighten(dark));
    px(g, x + w, armY + 9, 2, 2, j.skin);
    box(g, x - 2, armY, 2, 9, dark);
    px(g, x - 2, armY, 2, 1, lighten(dark));
    px(g, x - 2, armY + 9, 2, 2, j.skin);
  }
}

// Legs 2 px wide each + boots.
function drawLegs(g, j, stride) {
  const [dark] = j.cloth;
  const y = 29, h = 13;
  const dx = stride ? 1 : 0;
  box(g, 12 + dx, y, 2, h, darken(dark));
  box(g, 17 - dx, y, 2, h, darken(dark));
  px(g, 11 + dx, y + h, 3, 2, PALETTE['wood-dark']);
  px(g, 17 - dx, y + h, 3, 2, PALETTE['wood-dark']);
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
        px(g, 13, 17, 6, 8, PALETTE['wood-mid']);
        px(g, 13, 17, 6, 1, PALETTE['wood-light']);
        px(g, 14, 14, 1, 3, PALETTE.paper);
        px(g, 16, 13, 1, 4, PALETTE.paper);
        px(g, 18, 14, 1, 3, PALETTE.paper);
      }
      break;
    case 'hat': { // pointed triangle 8x10 (emberwright)
      const y0 = 10; // apex at y=10, base at y=19 overlapping head top
      for (let r = 0; r < 10; r++) {
        const half = Math.max(1, Math.round((r / 9) * 4));
        px(g, 16 - half, y0 + r, half * 2, 1, r % 3 === 0 ? lighten(j.cloth[1]) : j.cloth[1]);
      }
      px(g, 10, 15, 12, 1, darken(j.cloth[2])); // hat brim
      break;
    }
    case 'lowhood': // low hood over face with 2 px gold-light eye slit + red scarf
      if (back) {
        px(g, 10, 4, 12, 7, darken(j.cloth[0]));
        px(g, 11, 4, 10, 1, j.cloth[1]);
      } else {
        px(g, 10, 4, 12, 6, darken(j.cloth[0]));
        px(g, 11, 5, 10, 2, j.cloth[0]);
        px(g, 13, 9, 2, 2, PALETTE['gold-light']); // eye slit
        px(g, 17, 9, 2, 2, PALETTE['gold-light']);
        px(g, 10, 15, 12, 2, PALETTE.red); // scarf
      }
      break;
  }
  if (back && (j.extra === 'cape' || j.extra === 'cape1')) {
    px(g, 9, 15, j.extra === 'cape' ? 14 : 14, 1, darken(j.cloth[0]));
  }
}

// Helmet/hood per job drawn over the head (front/back), layer 4.
function drawHeadwear(g, j, view) {
  if (view === VIEWS.back) return; // handled by extras where needed
  switch (j.extra) {
    case 'cape': // helmet with 1 px visor slit
      px(g, 10, 4, 12, 4, PALETTE['stone-light']);
      px(g, 11, 4, 10, 1, lighten(PALETTE['stone-light']));
      px(g, 13, 8, 6, 1, PALETTE.black); // 1 px visor slit
      break;
    case 'cape1': // hood down
      px(g, 10, 4, 12, 3, darken(j.cloth[0]));
      px(g, 11, 4, 10, 1, lighten(j.cloth[1]));
      break;
    case 'lowhood': break; // drawn in extras
  }
}

function render(jobId, view) {
  const j = JOBS[jobId] || JOBS.ashblade;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // layer 1-4 paper-doll: back hair, body/skin, outfit, front hair/headwear
  drawLegs(g, j, false);
  drawExtras(g, j, view);
  drawBody(g, j, view);
  drawHead(g, j, view === VIEWS.back, false);
  drawHeadwear(g, j, view);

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
      g.fillRect(13, 9, 1, 1);
      g.fillRect(18, 9, 1, 1);
    }
    cache.set(key, c);
  }
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d').drawImage(cache.get(key), 0, 0);
  return out.getContext('2d').getImageData(0, 0, W, H);
}