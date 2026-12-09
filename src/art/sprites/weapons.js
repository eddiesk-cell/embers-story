import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §4: right = mirror of back, left = mirror of front.
const VIEWS = { front: 0, back: 1, left: 2, right: 3 };
const MIRROR = { right: 'front', left: 'back' };

const cache = new Map();

function adjust(color, f) {
  const n = parseInt(color.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
const lighten = (c) => adjust(c, 1.35);
const darken = (c) => adjust(c, 0.6);

function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

// ART §3: 1 px #16101c outline, then light/mid/dark tones. light = top-left edge.
function outlined(g, pts, fill, edge) {
  pts.forEach(([x, y, w, h]) => px(g, x - 1, y - 1, w + 2, h + 2, PALETTE.black));
  pts.forEach(([x, y, w, h]) => px(g, x, y, w, h, fill));
  if (edge) pts.forEach(([x, y, w, h]) => px(g, x, y, 1, h, edge));
}

const STEEL = PALETTE['stone-light'];
const STEEL_D = PALETTE['stone-mid'];
const WOOD = PALETTE['wood-mid'];
const WOOD_D = PALETTE['wood-dark'];
const WOOD_L = PALETTE['wood-light'];

// ART §3 blade: stone-light top-left edge, stone-mid body, dark spine.
function blade(g, x, y, w, h) {
  outlined(g, [[x, y, w, h]], STEEL_D, STEEL);
  px(g, x + w - 1, y, 1, h, darken(STEEL_D)); // spine on the right edge
}

function haft(g, x, y, h) {
  outlined(g, [[x, y, 2, h]], WOOD, WOOD_L); // 1 px wood-light highlight
}

// ART §4 attack offsets: sword wind-up 1 px back, strike 4 px forward.
// Bow: nock 2 (string pulled back), aim 2, release 1.
function offsetFor(kind, frame) {
  if (kind === 'bow') {
    const f = frame % 7;
    return f < 2 ? -2 : f < 4 ? -2 : f === 4 ? 0 : -1;
  }
  const f = frame % 4;
  if (f === 1) return -4;
  if (f === 0) return -1;
  return 0;
}

// Each kind: draw(g, back, frame) at 32×48. Sizes verbatim from ART §3 (sword 14, bow 10, dagger 8, staff 16).
const KINDS = {
  sword: {
    draw(g, back) {
      const bx = back ? 14 : 24;
      blade(g, bx, 8, 2, 14);
      outlined(g, [[bx - 2, 22, 6, 2]], PALETTE.gold); // crossguard
      px(g, bx, 24, 2, 3, WOOD_D); // grip
      px(g, bx - 1, 27, 4, 1, PALETTE.gold); // pommel
    },
  },
  axe: {
    draw(g, back) {
      const bx = back ? 14 : 24;
      haft(g, bx, 6, 18);
      outlined(g, [[bx - 4, 6, 4, 6], [bx - 6, 8, 2, 2]], STEEL_D, STEEL);
      px(g, bx - 3, 7, 1, 3, lighten(STEEL));
      px(g, bx, 24, 2, 3, WOOD_D);
    },
  },
  knife: {
    draw(g, back) {
      const bx = back ? 15 : 24;
      blade(g, bx, 12, 1, 6);
      outlined(g, [[bx - 2, 18, 5, 1]], WOOD_D); // guard
      px(g, bx, 19, 1, 3, WOOD_D);
    },
  },
  bow: {
    // 10 px curved limb (arc) + 1 px paper string; string pulled back when frame drawn.
    draw(g, back, frame) {
      const bx = back ? 12 : 24;
      const dir = back ? -1 : 1;
      // curved limb: tips at y=10 and y=20, belly bulging outward — 10 px tall arc
      const limb = [
        [bx + dir * 0, 10, 1, 1],
        [bx + dir * 1, 11, 2, 1],
        [bx + dir * 2, 12, 2, 2],
        [bx + dir * 2, 14, 2, 2],
        [bx + dir * 1, 16, 2, 2],
        [bx + dir * 0, 18, 1, 1],
        [bx + dir * 0, 19, 1, 1],
      ];
      limb.forEach(([x, y, w, h]) => px(g, x - 1, y - 1, w + 2, h + 2, PALETTE.black));
      limb.forEach(([x, y, w, h], i) => px(g, x, y, w, h, i === 3 || i === 4 ? WOOD_D : WOOD));
      // string joining both tips, pulled back by the draw offset
      const pull = -offsetFor('bow', frame) * dir;
      const sx = bx + pull;
      for (let y = 11; y <= 19; y++) {
        const t = (y - 11) / 8;
        const bowOut = Math.sin(Math.PI * t) * 2; // straight chord between tips
        const x = Math.round(bx + dir * bowOut + pull * (1 - Math.abs(2 * t - 1)));
        px(g, x, y, 1, 1, PALETTE.paper);
      }
    },
  },
  crossbow: {
    // stock along the arm + cross limbs + paper string
    draw(g, back) {
      const bx = back ? 10 : 12;
      outlined(g, [[bx, 16, 10, 2]], WOOD, WOOD_L); // stock
      outlined(g, [[bx + 4, 11, 2, 4], [bx + 4, 17, 2, 4]], WOOD_D); // cross limbs
      px(g, bx + 4, 12, 1, 3, PALETTE.paper); // string between limbs
      px(g, bx + 4, 16, 2, 2, STEEL); // latch
      px(g, bx, 18, 2, 4, WOOD_D); // rear grip
    },
  },
  staff: {
    // 16 px wood-dark, ember-glow flame gem 2 px + 1 px lava-mid around it (ART §3)
    draw(g, back) {
      const bx = back ? 14 : 24;
      haft(g, bx, 8, 19);
      g.fillStyle = WOOD_D; g.fillRect(bx - 1, 7, 4, 21);
      outlined(g, [[bx, 8, 2, 19]], WOOD_D, WOOD);
      outlined(g, [[bx - 1, 4, 4, 1]], PALETTE['lava-mid']); // 1 px lava-mid halo
      outlined(g, [[bx - 1, 5, 4, 2]], PALETTE['ember-glow']); // 2 px flame gem
      px(g, bx, 5, 1, 1, PALETTE['gold-light']);
    },
  },
  rod: {
    // paper shaft, 2 px holy gem
    draw(g, back) {
      const bx = back ? 14 : 24;
      outlined(g, [[bx, 12, 2, 13]], PALETTE.paper, lighten(PALETTE.paper));
      outlined(g, [[bx, 9, 2, 2]], PALETTE.holy, PALETTE.white); // holy gem
    },
  },
  shield: {
    // rim 1 px slate, gold boss, 2 tones of wood planks
    draw(g, back) {
      const sx = back ? 6 : 24;
      outlined(g, [[sx, 16, 8, 10]], WOOD);
      px(g, sx, 16, 8, 1, PALETTE.slate); // rim top
      px(g, sx, 25, 8, 1, PALETTE.slate); // rim bottom
      px(g, sx, 16, 1, 10, PALETTE.slate); // rim sides
      px(g, sx + 7, 16, 1, 10, darken(PALETTE.slate));
      px(g, sx + 1, 18, 6, 2, WOOD_D); // plank row 1
      px(g, sx + 1, 22, 6, 2, WOOD_L); // plank row 2
      px(g, sx + 3, 20, 2, 2, PALETTE.gold); // boss
    },
  },
};

function render(kind, view, frame) {
  const k = KINDS[kind] || KINDS.sword;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  g.translate(0, offsetFor(kind, frame));
  k.draw(g, view === VIEWS.back, frame);

  // front 3/4 is drawn; left/right are mirrors (ART §4).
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

export function weaponPart(kind, dir, frame) {
  const f = (frame | 0) % 4;
  const baseView = MIRROR[dir] ? (MIRROR[dir] === 'back' ? VIEWS.back : VIEWS.front) : (VIEWS[dir] ?? 0);
  const key = `${kind}|${baseView}|${f}`;
  if (!cache.has(key)) cache.set(key, render(kind, baseView, f));
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d').drawImage(cache.get(key), 0, 0);
  return out.getContext('2d').getImageData(0, 0, W, H);
}