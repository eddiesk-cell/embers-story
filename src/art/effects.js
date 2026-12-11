// m-art-effects — Effect textures: sparks, fire, smoke, embers (ART §8).
// Every effect is a particle recipe drawn as 1–3 px canvas sprites with NearestFilter.
// Exports: effectTexture(kind) -> CanvasTexture.
import * as THREE from 'three';
import { PALETTE } from './palette.js';

// --- shared helpers (mirrors textures.js) ------------------------------------
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return { c, g };
}

function toTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function px(g, col, x, y, a = 1) {
  g.globalAlpha = a; g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); g.globalAlpha = 1;
}

// tiny mulberry32 RNG (kept local so effects.js imports only palette.js)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- recipe: sparks (ART §8 "Sword hit sparks") --------------------------------
// 8 particles, 2 px, ember-glow → gold-light, radial burst from centre.
function drawSparks(g, w, h) {
  const r = rng(101);
  const cx = w / 2, cy = h / 2;
  const col = mix(rgb(PALETTE['ember-glow']), rgb(PALETTE['gold-light']), 0.5);
  const colHex = hex(col);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const dist = 2 + r() * 5; // radial burst spread (ART §8: speed 3 units/s, gravity −6)
    const px_x = Math.round(cx + Math.cos(angle) * dist);
    const px_y = Math.round(cy + Math.sin(angle) * dist);
    // 2×2 particle block (ART §8: 2 px)
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      px(g, colHex, px_x + dx, px_y + dy, 0.9);
    }
  }
  // centre glow (impact point)
  const glow = rgb(PALETTE['ember-glow']);
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    if (x * x + y * y <= 1.5) px(g, hex(glow), Math.round(cx + x), Math.round(cy + y), 1);
  }
}

// --- recipe: fire (ART §8 "Fire") ---------------------------------------------
// 2–3 px, lava-dark → lava-mid → lava-light → ember-glow by age.
// Flame shape: wider at base, narrowing upward.
function drawFire(g, w, h) {
  const r = rng(202);
  const cx = w / 2;
  const stages = [
    PALETTE['lava-dark'], PALETTE['lava-mid'],
    PALETTE['lava-light'], PALETTE['ember-glow'],
  ];
  // base glow quad (ART §8: alpha 0.4)
  const baseCol = rgb(PALETTE['ember-glow']);
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
    if (x * x + y * y <= 9) px(g, hex(baseCol), Math.round(cx + x), Math.round(h - 4 + y), 0.4);
  }
  // flame body: vertical column, tapering
  for (let y = 4; y < h - 4; y++) {
    const progress = (y - 4) / (h - 8); // 0 at bottom, 1 at top
    const width = Math.round(2 + (1 - progress) * 3); // wide at base, narrow at tip
    const stageIdx = Math.floor(progress * stages.length);
    const col = stages[Math.min(stageIdx, stages.length - 1)];
    for (let x = -width; x <= width; x++) {
      const jitter = r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0; // ±0.3 wobble (ART §8)
      const px_x = Math.round(cx + x + jitter);
      if (px_x >= 0 && px_x < w) px(g, col, px_x, y, 0.85);
    }
  }
  // ember tips (brightest stage)
  for (let i = 0; i < 3; i++) {
    const tx = Math.round(cx + (r() - 0.5) * 4);
    const ty = 3 + Math.floor(r() * 4);
    px(g, PALETTE['ember-glow'], tx, ty, 1);
  }
}

// --- recipe: smoke (ART §8 — no explicit smoke entry, derived from KO dust) ---
// paper alpha 0.5, 2 px, soft cloud shape.
function drawSmoke(g, w, h) {
  const r = rng(303);
  const cx = w / 2, cy = h / 2;
  // soft cloud: 2-3 overlapping blobs
  const blobs = [[0, 0, 6], [-3, -2, 5], [3, 2, 4]];
  for (const [bx, by, br] of blobs) {
    for (let y = -br; y <= br; y++) for (let x = -br; x <= br; x++) {
      const d2 = x * x + y * y;
      if (d2 > br * br) continue;
      const a = 0.3 + 0.2 * (1 - d2 / (br * br)); // denser at centre
      px(g, PALETTE.paper, Math.round(cx + bx + x), Math.round(cy + by + y), a * 0.5);
    }
  }
  // wispy tendrils (1 px paper, sparse)
  for (let i = 0; i < 8; i++) {
    const angle = r() * Math.PI * 2;
    const dist = 4 + r() * 6;
    px(g, PALETTE.paper, Math.round(cx + Math.cos(angle) * dist), Math.round(cy + Math.sin(angle) * dist), 0.3);
  }
}

// --- recipe: embers (ART §8 "Ambient embers (B5)") -----------------------------
// 1–2 px ember-glow alpha 0.7, rising from lava tiles.
function drawEmbers(g, w, h) {
  const r = rng(404);
  const cx = w / 2;
  // base glow (ember-glow alpha 0.4, like fire base)
  const baseCol = rgb(PALETTE['ember-glow']);
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
    if (x * x + y * y <= 9) px(g, hex(baseCol), Math.round(cx + x), Math.round(h - 3 + y), 0.4);
  }
  // rising embers: 1-2 px ember-glow alpha 0.7, scattered upward
  const count = 12;
  for (let i = 0; i < count; i++) {
    const ex = Math.round(cx + (r() - 0.5) * (w * 0.6)); // wobble ±0.4 (ART §8)
    const ey = Math.floor(r() * (h - 6)); // distributed vertically
    const size = r() < 0.5 ? 1 : 2;
    for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) {
      px(g, PALETTE['ember-glow'], ex + dx, ey + dy, 0.7);
    }
  }
  // a few brighter embers at the base (just spawned)
  for (let i = 0; i < 3; i++) {
    const ex = Math.round(cx + (r() - 0.5) * 4);
    px(g, PALETTE['ember-glow'], ex, h - 4 - Math.floor(r() * 3), 1);
  }
}

// --- recipe: ring (ART §8 Holy — 2 px ring outline, white) ---------------------
function drawRing(g, w, h) {
  const cx = w / 2, cy = h / 2;
  const radius = 14;
  for (let angle = 0; angle < Math.PI * 2; angle += 0.01) {
    const x = Math.round(cx + Math.cos(angle) * radius);
    const y = Math.round(cy + Math.sin(angle) * radius);
    px(g, PALETTE.white, x, y, 1);
    px(g, PALETTE.white, x + 1, y, 1);
    px(g, PALETTE.white, x, y + 1, 1);
    px(g, PALETTE.white, x + 1, y + 1, 1);
  }
}

// --- recipe: flash (ART §8 — white disc, soft edge, 3 alpha steps) -------------
function drawFlash(g, w, h) {
  const cx = w / 2, cy = h / 2;
  const radius = 7;
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const d2 = x * x + y * y;
      if (d2 > radius * radius) continue;
      const d = Math.sqrt(d2) / radius;
      let alpha = d < 0.33 ? 1.0 : d < 0.66 ? 0.6 : 0.25;
      px(g, PALETTE.white, Math.round(cx + x), Math.round(cy + y), alpha);
    }
  }
}

// --- recipe: bolt (ART §8 Lightning — jagged polyline, white core + blue-light) --
function drawBolt(g, w, h) {
  const r = rng(505);
  const segments = 8;
  const stepX = w / segments;
  let y = h / 2;
  for (let i = 0; i < segments; i++) {
    const x1 = Math.round(i * stepX);
    const x2 = Math.round((i + 1) * stepX);
    const y2 = y + (r() - 0.5) * 8;
    for (let x = x1; x <= x2; x++) {
      const t = (x - x1) / (x2 - x1 || 1);
      const py = Math.round(y + (y2 - y) * t);
      px(g, PALETTE.white, x, py, 1);
      px(g, PALETTE['blue-light'], x, py - 1, 0.8);
      px(g, PALETTE['blue-light'], x, py + 1, 0.8);
    }
    y = y2;
  }
}

// --- recipe: shard (ART §8 Ice — diamond water-foam + water-light glint) --------
function drawShard(g, w, h) {
  const diamond = [[1,0], [0,1], [1,1], [2,1], [1,2], [1,3]];
  for (const [x, y] of diamond) {
    px(g, PALETTE['water-foam'], x, y, 1);
  }
  px(g, PALETTE['water-light'], 2, 0, 1);
}

// --- recipe: dust (ART §8 KO — 3 stone-light pixels + one alpha 0.5) ------------
function drawDust(g, w, h) {
  px(g, PALETTE['stone-light'], 1, 1, 1);
  px(g, PALETTE['stone-light'], 2, 1, 1);
  px(g, PALETTE['stone-light'], 1, 2, 1);
  px(g, PALETTE['stone-light'], 2, 2, 0.5);
}

// --- recipe: bubble (ART §8 Poison — 4x4 ring teal-light, white centre) ---------
function drawBubble(g, w, h) {
  const ring = [[0,1], [0,2], [1,0], [2,0], [3,1], [3,2], [1,3], [2,3]];
  for (const [x, y] of ring) {
    px(g, PALETTE['teal-light'], x, y, 1);
  }
  px(g, PALETTE.white, 1, 1, 1);
}

// --- public API ----------------------------------------------------------------
const RECIPES = {
  sparks: drawSparks,
  fire: drawFire,
  smoke: drawSmoke,
  embers: drawEmbers,
  ring: drawRing,
  flash: drawFlash,
  bolt: drawBolt,
  shard: drawShard,
  dust: drawDust,
  bubble: drawBubble,
};

// aliases
RECIPES.spark = RECIPES.sparks;
RECIPES.ember = RECIPES.embers;

const SIZES = {
  ring: [32, 32],
  flash: [16, 16],
  bolt: [64, 16],
  shard: [4, 4],
  dust: [4, 4],
  bubble: [4, 4],
};

const cache = new Map();

export function effectTexture(kind) {
  const k = String(kind).toLowerCase();
  const recipe = RECIPES[k];
  if (!recipe) return effectTexture('sparks');
  if (cache.has(k)) return cache.get(k);

  const [w, h] = SIZES[k] || [16, 16];
  const { c, g } = makeCanvas(w, h);
  recipe(g, w, h);
  const tex = toTexture(c);
  cache.set(k, tex);
  return tex;
}