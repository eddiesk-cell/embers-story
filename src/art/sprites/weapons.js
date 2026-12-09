import { PALETTE } from '../palette.js';

const W = 32, H = 48;

// ART §4: right = mirror of back, left = mirror of front.
const VIEWS = { front: 0, back: 1, left: 2, right: 3 };
const MIRROR = { right: 'front', left: 'back' };

const cache = new Map();

function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

// ART §3: 1 px #16101c outline around a shape, then fill; light edge top-left.
function outlined(g, pts, fill, edge) {
  pts.forEach(([x, y, w, h]) => px(g, x - 1, y - 1, w + 2, h + 2, PALETTE.black));
  pts.forEach(([x, y, w, h]) => px(g, x, y, w, h, fill));
  if (edge) pts.forEach(([x, y, w, h]) => px(g, x, y, 1, h, edge));
}

const STEEL = PALETTE['stone-light'];
const WOOD = PALETTE['wood-mid'];
const WOOD_D = PALETTE['wood-dark'];
const WOOD_L = PALETTE['wood-light'];

// Each kind: one function(g, back) drawing at 32×48 in the held-weapon pose.
// Sizes verbatim from ART §3 job table (sword 14 px, bow 10, dagger 8, staff 16, rod gem 2).
const KINDS = {
  sword: {
    // 14 px blade, stone-light, gold crossguard (Ashblade).
    draw(g, back) {
      const bx = back ? 14 : 24;
      outlined(g, [[bx, 8, 2, 14], [bx - 2, 22, 6, 2]], STEEL, PALETTE.white);
      px(g, bx, 22, 2, 2, PALETTE.gold); // crossguard
      px(g, bx, 24, 2, 3, WOOD_D); // grip
      px(g, bx - 1, 27, 4, 1, PALETTE.gold); // pommel
    },
  },
  axe: {
    // Steel Axe: wood haft + steel head on one side.
    draw(g, back) {
      const bx = back ? 14 : 24;
      outlined(g, [[bx, 6, 2, 18]], WOOD, WOOD_L);
      outlined(g, [[bx - 4, 6, 4, 6], [bx - 6, 8, 2, 2]], STEEL, PALETTE.white);
      px(g, bx, 24, 2, 3, WOOD_D);
    },
  },
  knife: {
    // 8 px dagger, stone-light (Silkcut).
    draw(g, back) {
      const bx = back ? 15 : 24;
      outlined(g, [[bx, 12, 1, 6], [bx - 1, 12, 3, 1]], STEEL, PALETTE.white);
      px(g, bx - 2, 18, 5, 1, WOOD_D); // guard
      px(g, bx, 19, 1, 3, WOOD_D);
    },
  },
  bow: {
    // 10 px bow, wood-mid, paper string (Longshot).
    draw(g, back) {
      const bx = back ? 12 : 24;
      outlined(g, [[bx, 10, 2, 2], [bx + (back ? -2 : 0), 12, 2, 6], [bx, 18, 2, 2]], WOOD, WOOD_L);
      px(g, bx + 1, 11, 1, 8, PALETTE.paper); // string
    },
  },
  crossbow: {
    // Horizontal stock + bow, wood-mid, steel latch.
    draw(g, back) {
      const bx = back ? 10 : 12;
      outlined(g, [[bx, 16, 10, 2]], WOOD, WOOD_L);
      outlined(g, [[bx + 4, 11, 2, 10]], WOOD_D);
      px(g, bx + 4, 15, 2, 2, STEEL); // latch
      px(g, bx, 18, 2, 4, WOOD_D); // rear grip
    },
  },
  staff: {
    // 16 px staff, wood-dark, holy gem 2 px (Hearthkeeper).
    draw(g, back) {
      const bx = back ? 14 : 24;
      outlined(g, [[bx, 8, 2, 19]], WOOD_D, WOOD);
      outlined(g, [[bx, 5, 2, 2]], PALETTE.holy, PALETTE.white); // holy gem
    },
  },
  rod: {
    // Ember Rod: short staff, wood-dark, ember-glow gem 2 px.
    draw(g, back) {
      const bx = back ? 14 : 24;
      outlined(g, [[bx, 12, 2, 13]], WOOD_D, WOOD);
      outlined(g, [[bx, 9, 2, 2]], PALETTE['ember-glow'], PALETTE['gold-light']); // gem
    },
  },
  shield: {
    // 8×10 shield on the far arm, wood-mid + gold boss.
    draw(g, back) {
      const sx = back ? 6 : 24;
      outlined(g, [[sx, 16, 8, 10]], WOOD, WOOD_L);
      px(g, sx + 3, 20, 2, 2, PALETTE.gold); // boss
      px(g, sx, 16, 8, 1, WOOD_D);
    },
  },
};

function render(kind, view, frame) {
  const k = KINDS[kind] || KINDS.sword;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // ART §4 attack rows: wind-up = weapon 1 px back, strike = 4 px forward.
  const strike = frame % 4 === 1 ? -4 : frame % 4 === 0 ? -1 : 0;
  g.translate(0, strike);
  k.draw(g, view === VIEWS.back);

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