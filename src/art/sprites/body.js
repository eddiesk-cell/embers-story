import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §3: head <= 10x10, body 12x14, legs 2px wide, 1px outline, 4-tone shading,
// light from top-left. 3/4 front view; back view swaps face for hair.
const JOBS = {
  ashblade: { cloth: [PALETTE.blue, PALETTE['blue-light'], PALETTE['cloth-navy']], skin: PALETTE['skin-l2'], hair: PALETTE.ink, rim: PALETTE.stoneLight || PALETTE['stone-light'], weapon: 'sword' },
  longshot: { cloth: [PALETTE.teal, PALETTE['teal-light'], PALETTE['cloth-green']], skin: PALETTE['skin-l2'], hair: PALETTE['wood-dark'], rim: PALETTE['ember-glow'], weapon: 'bow' },
  warden: { cloth: [PALETTE.holy, PALETTE.paper, PALETTE['gold-light']], skin: PALETTE['skin-l2'], hair: PALETTE['wood-mid'], rim: PALETTE['sky-light'], weapon: 'rod' },
  emberwright: { cloth: [PALETTE.purple, PALETTE['purple-light'], PALETTE['cloth-plum']], skin: PALETTE['skin-l2'], hair: PALETTE.ink, rim: PALETTE['sky-light'], weapon: 'staff' },
  silkcut: { cloth: [PALETTE.slate, PALETTE['stone-mid'], PALETTE.ink], skin: PALETTE['skin-l3'], hair: PALETTE.ink, rim: PALETTE['stone-light'], weapon: 'dagger' },
};

const DIRS = { front: 0, back: 1, right: 2, left: 3 };

function put(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function outlineRect(g, x, y, w, h, fill) {
  put(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  put(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  put(g, x - 1, y, 1, h, PALETTE.black);
  put(g, x + w, y, 1, h, PALETTE.black);
  put(g, x, y, w, h, fill);
  // light from top-left: light edge top+left, dark edge bottom+right
  put(g, x, y, w, 1, shade(fill));
  put(g, x, y + h - 1, w, 1, shadeDark(fill));
}

function shade(color) { return lighten(color); }
function shadeDark(color) { return darken(color); }

const shadeCache = new Map();
function adjust(color, f) {
  const key = color + '|' + f;
  if (shadeCache.has(key)) return shadeCache.get(key);
  const n = parseInt(color.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f) | 0;
  const gg = Math.min(255, ((n >> 8) & 255) * f) | 0;
  const b = Math.min(255, (n & 255) * f) | 0;
  const out = `#${((r << 16) | (gg << 8) | b).toString(16).padStart(6, '0')}`;
  shadeCache.set(key, out);
  return out;
}
function lighten(c) { return adjust(c, 1.3); }
function darken(c) { return adjust(c, 0.65); }

// Head: 10x10 at x=11..20, y=6..15. Face on front/right; hair on back.
function drawHead(g, job, dir, blink) {
  const x = 11, y = 6, w = 10, h = 10;
  outlineRect(g, x, y, w, h, job.skin);
  // hair cap (front hair layer on top)
  put(g, x, y, w, 2, job.hair);
  put(g, x + 1, y + 2, 1, 1, job.hair);
  put(g, x + w - 2, y + 2, 1, 1, job.hair);
  const back = dir === DIRS.back;
  if (back) {
    // back hair covers whole head
    put(g, x, y, w, h, job.hair);
    put(g, x, y, w, 2, lighten(job.hair));
    return;
  }
  // eyes
  if (blink) {
    put(g, x + 2, y + 5, 2, 1, PALETTE.black);
    put(g, x + w - 4, y + 5, 2, 1, PALETTE.black);
  } else {
    put(g, x + 2, y + 4, 2, 2, PALETTE.black);
    put(g, x + w - 4, y + 4, 2, 2, PALETTE.black);
  }
  // mouth
  put(g, x + 4, y + 7, 2, 1, darken(job.skin));
}

// Body 12x14 at x=10..21, y=16..29
function drawBody(g, job) {
  const [dark, light, _] = job.cloth;
  const x = 10, y = 16, w = 12, h = 14;
  outlineRect(g, x, y, w, h, dark);
  // chest highlight (light tone)
  put(g, x + 3, y + 2, 6, 4, light);
  // belt
  put(g, x + 1, y + 9, w - 2, 2, PALETTE.woodDark || PALETTE['wood-dark']);
  // arms 2px each side
  put(g, x - 2, y + 1, 2, 10, dark);
  put(g, x + w, y + 1, 2, 10, dark);
  // hands
  put(g, x - 2, y + 11, 2, 2, job.skin);
  put(g, x + w, y + 11, 2, 2, job.skin);
}

// Legs: 2px wide each, y=30..42
function drawLegs(g, job, frame) {
  const [dark] = job.cloth;
  const legTop = 30, legH = 12;
  const off = frame === 0 ? 0 : (frame === 1 ? 2 : -2); // idle bob handled by body; walk stride
  put(g, 13, legTop, 2, legH, dark);
  put(g, 17, legTop, 2, legH, dark);
  // boots
  put(g, 12, legTop + legH, 3, 2, PALETTE.woodDark || PALETTE['wood-dark']);
  put(g, 17, legTop + legH, 3, 2, PALETTE.woodDark || PALETTE['wood-dark']);
  if (off) { put(g, 13, legTop + legH - 1, 2, 1, darken(dark)); }
}

// Weapon by job (ART §3 table)
function drawWeapon(g, job, frame) {
  switch (job.weapon) {
    case 'sword': // 14px, stone-light blade, gold crossguard, held right
      put(g, 25, 16, 1, 14, PALETTE['stone-light']);
      put(g, 24, 30, 3, 1, PALETTE.gold);
      put(g, 25, 31, 1, 3, PALETTE['wood-mid']);
      break;
    case 'bow': // 10px bow, wood-mid, paper string
      put(g, 25, 14, 1, 10, PALETTE['wood-mid']);
      put(g, 24, 15, 1, 1, PALETTE['wood-mid']);
      put(g, 24, 22, 1, 1, PALETTE['wood-mid']);
      put(g, 26, 15, 1, 7, PALETTE.paper);
      break;
    case 'rod': // short rod, paper, holy gem
      put(g, 25, 18, 1, 10, PALETTE.paper);
      put(g, 25, 16, 1, 2, PALETTE.holy);
      break;
    case 'staff': // 16px staff wood-dark, ember-glow gem
      put(g, 25, 12, 1, 16, PALETTE['wood-dark']);
      put(g, 25, 10, 1, 2, PALETTE['ember-glow']);
      break;
    case 'dagger': // 8px dagger, stone-light
      put(g, 25, 22, 1, 6, PALETTE['stone-light']);
      put(g, 24, 28, 3, 1, PALETTE.slate);
      break;
  }
}

// Rim-light: 1px overlay on top edge of head/body (sun from top-left).
function drawRim(g, job) {
  put(g, 10, 15, 12, 1, job.rim);
  put(g, 11, 5, 10, 1, job.rim);
}

export function bodyPart(job, dir, frame) {
  const j = JOBS[job] || JOBS.ashblade;
  const d = DIRS[dir] ?? 0;
  const f = (frame | 0) % 4;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // idle breathing: body bob 1px on frames 2-3 (ART §4)
  const bob = (f === 2 || f === 3) ? 1 : 0;
  g.save();
  g.translate(0, bob);

  drawLegs(g, j, f);
  drawBody(g, j);
  drawHead(g, j, d, f === 3); // blink on frame 3
  drawWeapon(g, j, f);
  drawRim(g, j);

  g.restore();

  return g.getImageData(0, 0, W, H);
}