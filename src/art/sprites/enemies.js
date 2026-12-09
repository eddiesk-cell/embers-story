import { PALETTE } from '../palette.js';
import { bodyPart } from './body.js';

// Enemy ids from src/data/enemies.js (GDD §8).
const HUMANS = {
  'compact-soldier': { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']] },
  'compact-crossbow': { cloth: [PALETTE.ink, PALETTE['wood-mid'], PALETTE['stone-light']] },
  'compact-war-priest': { cloth: [PALETTE.slate, PALETTE['stone-mid'], PALETTE.ink] },
  'cinder-knight': { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']] },
  'hollow-warden': { cloth: [PALETTE['lava-dark'], PALETTE['lava-mid'], PALETTE['lava-light']], boss: true },
};

// ART §3: creatures 32×32 or 48×32, no paper-doll, 2 px glowing eye dots.
const CREATURES = {
  emberwolf: { w: 48, h: 32, eyes: PALETTE['ember-glow'], cloth: PALETTE.slate },
  'moss-toad': { w: 32, h: 32, eyes: 'water-light', cloth: PALETTE['moss-mid'] },
  'ash-wraith': { w: 32, h: 48, eyes: 'water-light', cloth: PALETTE['stone-mid'], float: true },
  'bridge-troll': { w: 48, h: 48, eyes: PALETTE.red, cloth: PALETTE['dirt-mid'] },
  'ember-sentinel': { w: 48, h: 48, eyes: PALETTE['ember-glow'], cloth: PALETTE['lava-mid'] },
  'hollow-warden': null, // handled separately (boss, 3 phases)
};

// GDD §8: Hollow Warden 3 phases — ember family cloth intensifies per phase.
const WARDEN_CLOTH = [
  [PALETTE['lava-dark'], PALETTE['lava-mid'], PALETTE['lava-light']],
  [PALETTE['lava-dark'], PALETTE['lava-mid'], PALETTE['lava-light']],
  [PALETTE['lava-dark'], PALETTE['lava-light'], PALETTE['ember-glow']],
];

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

function box(g, x, y, w, h, fill) {
  px(g, x - 1, y - 1, w + 2, 1, PALETTE.black);
  px(g, x - 1, y + h, w + 2, 1, PALETTE.black);
  px(g, x - 1, y, 1, h, PALETTE.black);
  px(g, x + w, y, 1, h, PALETTE.black);
  px(g, x, y, w, h, fill);
}

function creatureCanvas(def, frame) {
  const c = document.createElement('canvas');
  c.width = def.w; c.height = def.h;
  const g = c.getContext('2d');
  const dark = def.cloth, mid = def.cloth, light = lighten(def.cloth);
  const w = def.w, h = def.h;
  const bob = frame === 2 ? 1 : 0;

  if (def.float) {
    // floating wraith: tapered shroud, no legs
    box(g, Math.floor(w / 4), 6 + bob, w / 2, h / 2, dark);
    px(g, Math.floor(w / 4), 6 + bob, w / 2, 2, mid);
    for (let i = 0; i < w / 4; i++) px(g, Math.floor(w / 2) - i / 2, h * 3 / 4 + bob, 1, 4, i % 2 ? dark : mid);
  } else {
    // body: wide and low (ART §3 creature silhouette)
    box(g, 4, h / 3 + bob, w - 8, h / 3, mid);
    px(g, 4, h / 3 + bob, w - 8, 2, lighten(mid));
    // head
    box(g, w - 14, h / 3 - 6 + bob, 10, 10, dark);
    // legs: 4 short stubs
    for (let i = 0; i < 4; i++) box(g, 6 + i * (w - 14) / 4, h * 2 / 3 + bob, 3, h / 6, darken(mid));
  }
  // 2 px glowing eye dots (only non-material colour allowed)
  const eyeY = def.float ? 10 + bob : h / 3 - 3 + bob;
  px(g, w - 12, eyeY, 2, 2, PALETTE[def.eyes]);
  px(g, w - 8, eyeY, 2, 2, PALETTE[def.eyes]);
  // rim-light: 1 px on sun-facing top edge (ART §3)
  px(g, 4, h / 3 + bob, w - 8, 1, lighten(mid));
  return c;
}

function wardenCanvas(phase, frame) {
  // Boss: 48×64, 2 px crown/horn accent in ember-glow (ART §3 bosses).
  const c = document.createElement('canvas');
  c.width = 48; c.height = 64;
  const g = c.getContext('2d');
  const [dark, mid, light] = WARDEN_CLOTH[Math.min(phase, 2)];
  const bob = frame === 2 ? 1 : 0;

  box(g, 12, 24 + bob, 24, 28, dark); // torso, cloak remnants
  px(g, 12, 24 + bob, 24, 2, mid);
  // shortcut: STORY line 107 stone #7a756e + seam #FF5A1F are not in PALETTE.
  // Upgrade trigger: palette gains a stone/wraith entry.
  box(g, 14, 6 + bob, 20, 18, darken('#7a756e')); // cracked stone head/body
  px(g, 14, 6 + bob, 2, 18, lighten('#7a756e'));
  for (let i = 0; i < 3; i++) px(g, 16 + i * 6, 10 + bob, 1, 8, phase >= 2 ? PALETTE['lava-light'] : PALETTE['lava-mid']); // glowing seams
  px(g, 18, 12 + bob, 2, 2, PALETTE.holy); // furnace-white eyes
  px(g, 20, 34 + bob, 8, 8, PALETTE['ember-glow']); // great ember in chest
  px(g, 22, 36 + bob, 4, 4, PALETTE['lava-mid']);
  for (let i = 0; i < 2; i++) { // 2 px crown/horn accent
    px(g, 16 + i * 14, 2 + bob, 2, 4, PALETTE['ember-glow']);
  }
  for (let i = 0; i < 2; i++) px(g, 10, 44 + bob + i * 6, 4, 2, PALETTE['stone-mid']); // chains of office
  for (let i = 0; i < 2; i++) px(g, 34, 44 + bob + i * 6, 4, 2, PALETTE['stone-mid']);
  box(g, 16, 52 + bob, 6, 10, darken(dark)); // legs
  box(g, 26, 52 + bob, 6, 10, darken(dark));
  if (phase >= 1) { // phase 2+: Protect glow rim
    px(g, 11, 24 + bob, 1, 28, PALETTE['ember-glow']);
    px(g, 36, 24 + bob, 1, 28, PALETTE['ember-glow']);
  }
  if (phase >= 2) px(g, 8, 60, 32, 2, PALETTE.red); // phase 3: burn aura at feet
  return c;
}

function renderHuman(id, dir, frame, phase) {
  if (HUMANS[id].boss) return wardenCanvas(phase, frame); // boss overrides paper-doll
  // Palette-swapped paper-doll via body.js; cloth trio remapped from ART §3.
  // body.js writes derived shades (lighten/darken), so tint by hue family
  // (bluish cloth pixels) rather than exact hex — otherwise most cloth stays navy.
  const img = bodyPart('ashblade', dir, frame);
  const c = document.createElement('canvas');
  c.width = 32; c.height = 48;
  const g = c.getContext('2d');
  g.putImageData(img, 0, 0);
  const d = g.getImageData(0, 0, 32, 48);
  const swap = HUMANS[id].cloth;
  const lumOf = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
  };
  // nearest band: 0 = dark, 1 = mid, 2 = light (by luminance)
  const bandOf = (l) => (l < 45 ? 0 : l < 110 ? 1 : 2);
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue;
    const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2];
    // bluish cloth family: hue in 200-260 deg, saturation above ~0.15,
    // excludes skin (warm) and stone/slate hair (near-neutral grey).
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    const sat = mx ? (mx - mn) / mx : 0;
    let h = 0;
    if (mx !== mn) {
      if (mx === r) h = (60 * ((gg - b) / (mx - mn)) + 360) % 360;
      else if (mx === gg) h = 60 * ((b - r) / (mx - mn)) + 120;
      else h = 60 * ((r - gg) / (mx - mn)) + 240;
    }
    const isCloth = sat > 0.15 && h >= 200 && h <= 260;
    if (!isCloth) continue;
    const band = bandOf(r * 0.3 + gg * 0.59 + b * 0.11);
    const col = swap[band];
    d.data[i] = parseInt(col.slice(1, 3), 16);
    d.data[i + 1] = parseInt(col.slice(3, 5), 16);
    d.data[i + 2] = parseInt(col.slice(5, 7), 16);
  }
  g.putImageData(d, 0, 0);
  return c;
}

export function enemySprite(id, dir, frame) {
  const f = (frame | 0) % 4;
  const d = MIRROR_DIR(dir);
  const key = `${id}|${d}|${f}`;
  if (cache.has(key)) {
    const src = cache.get(key);
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    out.getContext('2d').drawImage(src, 0, 0);
    return { canvas: out, width: src.width, height: src.height, frames: 4 };
  }
  const phase = id === 'hollow-warden' ? 1 + (f % 3) : 0; // warden phases shown across frames
  const c = HUMANS[id] ? renderHuman(id, d, f, phase) : creatureCanvas(CREATURES[id] || CREATURES['emberwolf'], f);
  cache.set(key, c);
  return enemySprite(id, dir, frame);
}

// ART §4: right = mirror of back, left = mirror of front (matches body.js/weapons.js).
const MIRROR = { right: 'front', left: 'back' };
function MIRROR_DIR(dir) {
  return MIRROR[dir] || dir || 'front';
}