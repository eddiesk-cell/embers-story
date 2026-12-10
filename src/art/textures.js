// m-art-textures — Procedural terrain textures: layered recipes and variation (ART §2).
// Every pixel drawn by code at runtime: canvas 2D -> THREE.CanvasTexture, NearestFilter, no mipmaps.
import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { grade } from './palette.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// --- colour maths ---------------------------------------------------------
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mul = (c, k) => c.map((v) => v * k);
const desat = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return mix(c, [l, l, l], k); };
const mulHex = (h, k) => hex(mul(rgb(h), k));
const desatHex = (h, k) => hex(desat(rgb(h), k));

// --- shared helpers every recipe uses (ART §2 "Layered recipes") ----------
const hash = (x, y, seed) => {
  let n = Math.imul(x * 374761393 + y * 668265263 + (seed | 0) * 2147483647, 2246822519);
  n ^= n >>> 13;
  return (n >>> 0) >>> 0;
};

// hash-based value noise, bilinear upsample, returns 0..1 Float32Array
function valueNoise(w, h, seed, scale) {
  const gw = Math.ceil(w / scale) + 1, gh = Math.ceil(h / scale) + 1;
  const g = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) g[y * gw + x] = (hash(x, y, seed) >>> 8) / 16777216;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const fx = x / scale, fy = y / scale;
      const x0 = Math.min(Math.floor(fx), gw - 1), y0 = Math.min(Math.floor(fy), gh - 1);
      const tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1];
      out[y * w + x] = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
    }
  }
  return out;
}

// 4x4 Bayer matrix dither: true when this pixel takes the second colour
const orderedDither = (x, y, lvl, levels = 1) => BAYER[(x % 4) + (y % 4) * 4] / 16 < lvl * levels;

function px(g, col, x, y, a = 1) {
  g.globalAlpha = a; g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); g.globalAlpha = 1;
}

function edgeHighlightTop(g, col, w) {
  g.globalAlpha = 0.5; g.fillStyle = col; g.fillRect(0, 0, w, 1); g.globalAlpha = 1;
}

// side faces: multiply by k (0.72 default) and desaturate 15% (ART §2 sideDarken)
const sideDarken = (h, k = 0.72) => desatHex(mulHex(h, k), 0.15);

function bakeAO(g, w, h) {
  const r = Math.max(w, h);
  for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grd.addColorStop(0, 'rgba(22,16,28,0.25)');
    grd.addColorStop(1, 'rgba(22,16,28,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }
  g.globalAlpha = 0.15; g.strokeStyle = PALETTE.black; g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, w - 1, h - 1); g.globalAlpha = 1;
}

// noise field -> base colour, biased dark/light with Bayer dithering between the two
function noiseBase(g, w, h, noise, scale, seed, base, dark, light, amp, darkCut, lightCut) {
  const b = rgb(base), d = rgb(dark), l = rgb(light);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise[y * w + x];
      let c = b;
      if (n < darkCut) c = mix(b, d, (1 - n / darkCut) * amp);
      else if (n > lightCut) c = mix(b, l, ((n - lightCut) / (1 - lightCut)) * amp);
      // ordered dither on every colour transition: quantise to 6 steps
      const q = Math.round(n * 6);
      if (orderedDither(x, y, (n * 6 - q + 1) / 2, 0.5)) c = mix(c, b, 0.15);
      g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
    }
  }
  void scale; void seed;
}

// jagged crack polyline (ART §2: cracks)
function crack(g, rng, w, h, col, len, alpha) {
  let x = rng.int(w), y = rng.int(h);
  for (let i = 0; i < len; i++) {
    px(g, col, x, y, alpha);
    x += rng.int(3) - 1; y += rng.int(3) - 1;
    if (x < 0 || y < 0 || x >= w || y >= h) return;
  }
}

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
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// --- recipes (ART §2, numbers verbatim) -----------------------------------
// Each recipe: (g, w, h, rng, variant) draws the TOP face; sides drawn separately, darker.

function drawGrass(g, w, h, rng, variant) {
  const noise = valueNoise(w, h, hash(1, variant, 100), 8);
  // Push dark/light patches harder: amp 0.28 (was 0.14), wider cuts 0.3/0.7 (was 0.4/0.6)
  noiseBase(g, w, h, noise, 8, variant, PALETTE['grass-mid'], PALETTE['grass-dark'], PALETTE['grass-light'], 0.28, 0.3, 0.7);
  const blades = 3 + rng.int(4);
  for (let i = 0; i < blades; i++) {
    const bx = rng.int(w), by = rng.int(Math.floor(h / 3));
    for (let k = 0; k < 3; k++) px(g, PALETTE['grass-light'], bx, by + k, 0.8);
  }
  const pebbles = 1 + rng.int(2);
  for (let i = 0; i < pebbles; i++) px(g, PALETTE['stone-mid'], rng.int(w), rng.int(h), 1);
  bakeAO(g, w, h);
  edgeHighlightTop(g, PALETTE['grass-light'], w);
}

// grass/moss sides: dirt face with a green fringe on top (ART §2)
function grassSide(g, w, h, rng) {
  const noise = valueNoise(w, h, rng.int(99), 8);
  noiseBase(g, w, h, noise, 8, 1, mulHex(PALETTE['grass-mid'], 0.6), PALETTE['grass-dark'], PALETTE['grass-light'], 0.12, 0.4, 0.6);
  // dirt body
  g.fillStyle = mulHex(PALETTE['dirt-mid'], 0.75); g.fillRect(0, 3, w, h - 3);
  const dirtNoise = valueNoise(w, h, rng.int(99) + 1, 6);
  for (let y = 3; y < h; y++) for (let x = 0; x < w; x++) {
    const n = dirtNoise[y * w + x];
    if (n > 0.75) px(g, mulHex(PALETTE['dirt-dark'], 0.8), x, y, 0.8);
    else if (n < 0.2) px(g, PALETTE['dirt-mid'], x, y, 0.5);
  }
  // green fringe: 2 px grass-dark cap with dithered drip into row 2
  g.fillStyle = mulHex(PALETTE['grass-mid'], 0.7); g.fillRect(0, 0, w, 2);
  for (let x = 0; x < w; x++) if (orderedDither(x, 2, 0.5)) px(g, mulHex(PALETTE['grass-dark'], 0.8), x, 2);
  bakeAO(g, w, h);
}

function drawDirt(g, w, h, rng, variant) {
  const noise = valueNoise(w, h, hash(2, variant, 100), 6);
  noiseBase(g, w, h, noise, 6, variant, PALETTE['dirt-mid'], PALETTE['dirt-dark'], PALETTE['dirt-light'], 0.10, 0.4, 0.6);
  const clusters = 2 + rng.int(3);
  for (let i = 0; i < clusters; i++) {
    const cx = rng.int(w), cy = rng.int(h);
    for (let k = 0; k < 3; k++) px(g, PALETTE['stone-mid'], cx + rng.int(3) - 1, cy + rng.int(3) - 1, 1);
    px(g, PALETTE['stone-light'], cx, cy, 1);
  }
  const cracks = 3 + rng.int(3);
  for (let i = 0; i < cracks; i++) crack(g, rng, w, h, PALETTE['dirt-dark'], 3 + rng.int(3), 0.6);
  g.globalAlpha = 0.25; g.fillStyle = PALETTE['sand-light']; g.fillRect(0, 0, w, 1); g.globalAlpha = 1;
  bakeAO(g, w, h);
}

function drawStone(g, w, h, rng, variant) {
  const noise = valueNoise(w, h, hash(3, variant, 100), 5);
  noiseBase(g, w, h, noise, 5, variant, PALETTE['stone-mid'], desatHex(PALETTE['slate'], 0), PALETTE['stone-light'], 0.12, 0.4, 0.6);
  const cracks = 3 + rng.int(3);
  for (let i = 0; i < cracks; i++) crack(g, rng, w, h, PALETTE.ink, 4 + rng.int(5), 0.7);
  const chips = 2 + rng.int(3);
  for (let i = 0; i < chips; i++) {
    const cx = rng.int(w), cy = rng.int(h);
    px(g, PALETTE['stone-light'], cx, cy, 1); px(g, PALETTE['stone-light'], cx + 1, cy, 1);
    px(g, PALETTE.ink, cx, cy + 1, 1);
  }
  g.globalAlpha = 0.4; g.fillStyle = PALETTE['stone-light']; g.fillRect(0, 0, w, 1); g.globalAlpha = 1;
  bakeAO(g, w, h);
}

function stoneSide(g, w, h) {
  const noise = valueNoise(w, h, 3, 5);
  noiseBase(g, w, h, noise, 5, 1, mulHex(PALETTE['stone-mid'], 0.75), PALETTE.slate, PALETTE['stone-light'], 0.10, 0.4, 0.6);
  // mortar lines: 1 px slate every 8 px on wall faces
  g.fillStyle = PALETTE.slate;
  for (let y = 8; y < h; y += 8) g.fillRect(0, y, w, 1);
  bakeAO(g, w, h);
}

function drawMoss(g, w, h, rng, variant) {
  drawGrass(g, w, h, rng, variant);
  const noise = valueNoise(w, h, hash(4, variant, 100), 6);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (noise[y * w + x] > 0.55) px(g, PALETTE['moss-mid'], x, y, 1);
      else if (noise[y * w + x] > 0.5) px(g, PALETTE['moss-mid'], x, y, 0.5); // dithered blob edge
    }
  }
  for (let i = 0; i < 24; i++) px(g, PALETTE['moss-light'], rng.int(w), rng.int(h), 0.9);
  bakeAO(g, w, h);
}

function drawSand(g, w, h, rng, variant) {
  const noise = valueNoise(w, h, hash(5, variant, 100), 10);
  noiseBase(g, w, h, noise, 10, variant, PALETTE['sand-mid'], PALETTE['sand-dark'], PALETTE['sand-light'], 0.08, 0.4, 0.6);
  // 4-8 ripple arcs: 1 px sand-dark curves 5-9 px wide, alpha 0.5, spaced 6-8 px
  const arcs = 4 + rng.int(5);
  for (let i = 0; i < arcs; i++) {
    const cy = 2 + i * (6 + rng.int(3));
    const width = 5 + rng.int(5);
    for (let x = 0; x < w; x++) {
      const y = cy + Math.round(Math.sin((x / width) * Math.PI) * 1.5);
      px(g, PALETTE['sand-dark'], x, y, 0.5);
    }
  }
  const shells = 1 + rng.int(2);
  for (let i = 0; i < shells; i++) px(g, PALETTE.paper, rng.int(w), rng.int(h), 1);
  g.globalAlpha = 0.5; g.fillStyle = PALETTE['sand-light']; g.fillRect(0, 0, w, 1); g.globalAlpha = 1;
  bakeAO(g, w, h);
}

function sandSide(g, w, h) {
  const noise = valueNoise(w, h, 5, 10);
  noiseBase(g, w, h, noise, 10, 1, mulHex(PALETTE['sand-mid'], 0.8), PALETTE['sand-dark'], PALETTE['sand-light'], 0.08, 0.4, 0.6);
  bakeAO(g, w, h);
}

function drawWood(g, w, h, rng, variant) {
  const noise = valueNoise(w, h, hash(6, variant, 100), 6);
  noiseBase(g, w, h, noise, 6, variant, PALETTE['wood-mid'], PALETTE['wood-dark'], PALETTE['wood-light'], 0.08, 0.4, 0.6);
  // 4 horizontal planks of 8 px, gaps 1 px (wood-dark)
  for (let p = 0; p < 4; p++) {
    const y0 = p * 8;
    g.fillStyle = PALETTE['wood-dark']; g.fillRect(0, y0 + 7, w, 1);
    for (let i = 0; i < 2 + rng.int(2); i++) {
      const gy = y0 + 1 + rng.int(6);
      for (let x = 0; x < w; x++) px(g, PALETTE['wood-dark'], x, gy + Math.round(Math.sin(x / 5 + i) * 0.8), 0.5);
    }
    px(g, PALETTE.slate, 1, y0 + 4, 1); px(g, PALETTE.slate, w - 2, y0 + 4, 1);
  }
  g.globalAlpha = 0.5; g.fillStyle = PALETTE['wood-light']; g.fillRect(0, 0, w, 1); g.globalAlpha = 1;
  bakeAO(g, w, h);
}

function drawWater(g, w, h, rng, t) {
  const noise = valueNoise(w, h, hash(7, Math.round(t * 10), 100), 6);
  // noise offset by time: scroll x by t*2 px, wrap
  const off = Math.round(t * 2);
  const base = rgb(PALETTE['water-mid']);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise[y * w + ((x + off) % w)];
      let c = base;
      if (n > 0.7) c = mix(base, rgb(PALETTE['water-dark']), 0.5);
      g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
    }
  }
  // 2 caustic lines: 1 px water-light sine waves, alpha 0.6, offset by t*4
  const off2 = Math.round(t * 4);
  for (const ly of [Math.floor(h / 3), Math.floor((h * 2) / 3)]) {
    for (let x = 0; x < w; x++) {
      const y = ly + Math.round(Math.sin((x + off2) / 4) * 2);
      if (y >= 0 && y < h) px(g, PALETTE['water-light'], x, y, 0.6);
    }
  }
  // foam edge: 2 px water-foam on all 4 edges (neighbour is land), dithered
  g.globalAlpha = 0.8; g.fillStyle = PALETTE['water-foam'];
  g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
  g.globalAlpha = 1;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
    if (edge && !orderedDither(x, y, 0.5, 0.6)) px(g, PALETTE['water-mid'], x, y, 0.6);
  }
  bakeAO(g, w, h);
}

function drawLava(g, w, h, rng, t) {
  const noise = valueNoise(w, h, hash(8, Math.round(t * 10), 100), 7);
  const off = Math.round(t * 1.5);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise[y * w + ((x + off) % w)];
      g.fillStyle = PALETTE['lava-mid']; g.fillRect(x, y, 1, 1);
      if (n > 0.65) px(g, PALETTE['lava-dark'], x, y, orderedDither(x, y, 0.5, 0.7) ? 1 : 0.6);
      else if (n < 0.3) {
        px(g, PALETTE['lava-light'], x, y, 0.9);
        if (orderedDither(x, y, 0.3, 0.5)) px(g, PALETTE['ember-glow'], x, y, 0.9);
      }
    }
  }
  // 2-3 rising ember dots (1 px ember-glow, animated y offset, wrap)
  const dots = 2 + rng.int(2);
  for (let i = 0; i < dots; i++) {
    const ex = (rng.int(w) + Math.floor(t * 0.5)) % w;
    const ey = (h - 1 - ((rng.int(h) + Math.floor(t * 2)) % h));
    px(g, PALETTE['ember-glow'], ex, ey, 1);
  }
  bakeAO(g, w, h);
}

function drawRoof(g, w, h, rng, variant) {
  const col = rng.chance(0.5) ? PALETTE.blue : PALETTE.red;
  const lite = col === PALETTE.blue ? PALETTE['blue-light'] : PALETTE['red-light'];
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  // 4 rows of 8 px scallops
  for (let r = 0; r < 4; r++) {
    const y0 = r * 8;
    g.fillStyle = PALETTE.ink; g.fillRect(0, y0 + 7, w, 1);
    for (let sx = 0; sx < w; sx += 4) {
      for (let k = 0; k < 7; k++) {
        const dx = Math.round(Math.sin((k / 7) * Math.PI));
        px(g, col, sx + dx, y0 + k, 1);
        px(g, PALETTE.ink, sx + dx, y0 + k, 1);
      }
      px(g, lite, sx + Math.round(Math.sin(0.4 * Math.PI)), y0 + 1, 1);
      px(g, lite, sx + 1, y0 + 2, 1);
    }
  }
  g.globalAlpha = 0.5; g.fillStyle = PALETTE['blue-light']; g.fillRect(0, 0, w, 1); g.globalAlpha = 1;
  bakeAO(g, w, h);
  // vary roof pattern by variant: offset scallop rows
  if (variant > 0) {
    g.fillStyle = mulHex(col, 0.9);
    for (let r = 0; r < 4; r++) {
      const y0 = r * 8;
      for (let sx = 0; sx < w; sx += 4) {
        for (let k = 0; k < 6; k++) {
          const dx = Math.round(Math.sin(((k + variant) / 7) * Math.PI));
          px(g, mulHex(col, 0.95), sx + dx, y0 + k, 1);
        }
      }
    }
  }
}

const RECIPES = {
  grass: { draw: drawGrass, side: grassSide, rot: true },
  dirt: { draw: drawDirt, side: null, rot: true },
  stone: { draw: drawStone, side: stoneSide, rot: true },
  moss: { draw: drawMoss, side: grassSide, rot: true },
  sand: { draw: drawSand, side: sandSide, rot: true },
  wood: { draw: drawWood, side: null, rot: false },
  water: { draw: drawWater, side: null, rot: false },
  lava: { draw: drawLava, side: null, rot: false },
  roof: { draw: drawRoof, side: null, rot: false },
};

// --- public API ------------------------------------------------------------
// ART §2: 4 variants per material, seed = (kind, variant, mapId). mapId drives the grade tint bias.
const cache = new Map();
const animated = new Set();

const GRADE_BIAS = {
  b1: 'grass', b2: 'moss', b3: 'sand', b4: 'stone', b5: 'lava', town: 'wood', world: 'dirt', title: 'dirt',
};

export function terrainTexture(kind, mapId = '') {
  const k = String(kind).toLowerCase();
  const map = String(mapId || '').toLowerCase();
  const recipe = RECIPES[k];
  if (!recipe) return terrainTexture('dirt', mapId);
  
  // Generate all 4 variants for this kind/map combination
  const textures = [];
  for (let variant = 0; variant < 4; variant++) {
    // Seed by (kind, variant, mapId) so all random placements differ clearly
    const seed = hash(k.charCodeAt(0), variant, map.charCodeAt(0) || 0);
    const key = `${k}:${map}:${variant}`;
    
    if (cache.has(key)) {
      textures.push(cache.get(key));
      continue;
    }
    
    const rng = makeRngLike(seed);
    const { c, g } = makeCanvas(32, 32);
    recipe.draw(g, 32, 32, rng, variant);
    
    // per-map grade: multiply the whole face by the grade tint (ART §1 grade is the tint multiplier)
    const gr = grade(map);
    if (gr.tint !== '#ffffff') {
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.25;
      g.fillStyle = gr.tint;
      g.fillRect(0, 0, 32, 32);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    
    const tex = toTexture(c);
    tex.__kind = k;
    tex.__variant = variant;
    cache.set(key, tex);
    textures.push(tex);
    if (k === 'water' || k === 'lava') animated.add(tex);
  }
  
  // Return variant 0 by default (for backward compatibility)
  return textures[0];
}

// Side picture for a kind: returns a texture, or null when the kind has none.
const sideCache = new Map();
export function terrainSideTexture(kind, mapId = '') {
  const k = String(kind).toLowerCase();
  const map = String(mapId || '').toLowerCase();
  const recipe = RECIPES[k];
  if (!recipe || !recipe.side) return null;
  const key = `side:${k}:${map}:0`;
  if (sideCache.has(key)) return sideCache.get(key);
  const rng = makeRngLike(hash(k.charCodeAt(0), 0, map.charCodeAt(0) || 0));
  const { c, g } = makeCanvas(32, 32);
  recipe.side(g, 32, 32, rng, 0);
  const gr = grade(map);
  if (gr.tint !== '#ffffff') {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.25;
    g.fillStyle = gr.tint;
    g.fillRect(0, 0, 32, 32);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  const tex = toTexture(c);
  sideCache.set(key, tex);
  return tex;
}

// Get all 4 variants for a kind/map combination
export function terrainTextureVariants(kind, mapId = '') {
  const k = String(kind).toLowerCase();
  const map = String(mapId || '').toLowerCase();
  const recipe = RECIPES[k];
  if (!recipe) return [];
  
  // Ensure all variants are generated
  terrainTexture(kind, mapId);
  
  const variants = [];
  for (let variant = 0; variant < 4; variant++) {
    const key = `${k}:${map}:${variant}`;
    if (cache.has(key)) variants.push(cache.get(key));
  }
  return variants;
}

export function propTexture(kind) {
  const k = String(kind).toLowerCase();
  const key = `prop:${k}`;
  if (cache.has(key)) return cache.get(key);
  const tex = toTexture(drawProp(k));
  cache.set(key, tex);
  return tex;
}

// --- prop billboards (ART §2 "Props": 1 px ink outline, 4-tone shading) ----
// Contact shadow: 0.35 alpha ellipse under the prop (16x8 px centered at bottom)
function contactShadow(g, cx, cy) {
  g.globalAlpha = 0.35;
  g.fillStyle = PALETTE.ink;
  for (let y = -4; y <= 4; y++) {
    for (let x = -8; x <= 8; x++) {
      if ((x / 8) ** 2 + (y / 4) ** 2 <= 1) px(g, PALETTE.ink, cx + x, cy + y, 0.35);
    }
  }
  g.globalAlpha = 1;
}

function outline1px(g, x, y, w, h, col) {
  g.fillStyle = PALETTE['ink'];
  g.fillRect(x - 1, y, w + 2, 1);
  g.fillRect(x - 1, y + h, w + 2, 1);
  g.fillRect(x, y - 1, 1, h + 2);
  g.fillRect(x + w, y - 1, 1, h + 2);
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
}

function drawProp(kind) {
  const { c, g } = makeCanvas(32, 48);
  const rng = makeRngLike(hash(kind.length, 7, 5));

  if (kind === 'tree') {
    contactShadow(g, 16, 46);
    outline1px(g, 13, 28, 6, 18, PALETTE['wood-dark']);
    for (let i = 0; i < 3; i++) px(g, PALETTE['wood-mid'], 14 + i * 2, 30 + rng.int(12), 1);
    const blobs = [[16, 20, 12], [10, 24, 10], [22, 24, 10]];
    for (const [cx, cy, r] of blobs) {
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r) continue;
        const py = cy + y, pxx = cx + x;
        if (pxx < 0 || py < 0 || pxx >= 32 || py >= 48) continue;
        let col = PALETTE['grass-mid'];
        if (x + y < -r * 0.5) col = PALETTE['grass-light'];
        else if (x + y > r * 0.5) col = PALETTE['grass-dark'];
        px(g, col, pxx, py, 1);
      }
    }
    for (let i = 0; i < 5; i++) px(g, PALETTE.ink, 8 + rng.int(16), 16 + rng.int(16), 1);
    for (let i = 0; i < 4; i++) px(g, PALETTE['grass-light'], 8 + rng.int(16), 46 + rng.int(2), 1);
  } else if (kind === 'dead-tree') {
    contactShadow(g, 16, 46);
    outline1px(g, 14, 20, 4, 26, PALETTE['wood-dark']);
    for (let i = 0; i < 3; i++) px(g, PALETTE['wood-mid'], 15, 22 + i * 8, 1);
    // 5 clearly separate bare branches: 2px thick, spread both sides, with forks
    const branches = [
      { x: 14, y: 26, len: 8, angle: 2.4, fork: 0.6 },   // left-up
      { x: 13, y: 30, len: 7, angle: 2.8, fork: 0.7 },   // left-down
      { x: 18, y: 32, len: 8, angle: 0.8, fork: 0.5 },   // right-up
      { x: 18, y: 36, len: 9, angle: 0.4, fork: 0.6 },   // right-down
      { x: 16, y: 38, len: 7, angle: 1.4, fork: 0.4 },   // right-middle
    ];
    for (const b of branches) {
      let bx = b.x, by = b.y;
      const cos = Math.cos(b.angle), sin = Math.sin(b.angle);
      for (let i = 0; i < b.len; i++) {
        px(g, PALETTE['wood-dark'], bx, by);
        px(g, PALETTE['wood-dark'], bx + 1, by);
        bx += Math.round(cos * 1.1);
        by -= Math.round(sin * 1.1);
        if (i === Math.floor(b.len * b.fork)) {
          bx += Math.round(cos * 0.8);
          by -= Math.round(sin * 0.8);
        }
      }
    }
  } else if (kind === 'rock') {
    contactShadow(g, 16, 46);
    // Rock body: stone-light top with noise, darker sides
    const noise = valueNoise(32, 48, hash(0, 0, 99), 4);
    for (let y = 26; y < 40; y++) {
      for (let x = 6; x < 26; x++) {
        const n = noise[y * 32 + x];
        let col = PALETTE['stone-mid'];
        if (y < 32) {
          // Top face: stone-light with noise
          col = n < 0.35 ? PALETTE['stone-mid'] : PALETTE['stone-light'];
        } else {
          // Sides: darker
          col = mulHex(PALETTE['stone-mid'], 0.75);
        }
        px(g, col, x, y, 1);
      }
    }
    // 2 cracks in ink
    crack(g, rng, 32, 48, PALETTE.ink, 6, 0.7);
    crack(g, rng, 32, 48, PALETTE.ink, 5, 0.6);
    // Moss patch only for B2/B4 (deterministic: moss-mid on one side)
    for (let i = 0; i < 16; i++) px(g, PALETTE['moss-mid'], 8 + rng.int(6), 30 + rng.int(8), 0.8);
  } else if (kind === 'torch') {
    contactShadow(g, 16, 46);
    outline1px(g, 15, 12, 2, 30, PALETTE['wood-dark']);
    g.fillStyle = PALETTE.slate; g.fillRect(13, 16, 6, 3);
    for (const [r, col] of [[4, PALETTE['lava-dark']], [3, PALETTE['lava-mid']], [2, PALETTE['ember-glow']]]) {
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) px(g, col, 16 + x, 10 + y, 1);
      }
    }
  } else if (kind === 'crate') {
    contactShadow(g, 16, 46);
    outline1px(g, 4, 20, 24, 24, PALETTE['wood-mid']);
    g.fillStyle = PALETTE['wood-dark'];
    g.fillRect(4, 20, 24, 2); g.fillRect(4, 42, 24, 2);
    for (let i = 0; i < 24; i++) { px(g, PALETTE['wood-dark'], 4 + i, 20 + i, 1); px(g, PALETTE['wood-dark'], 27 - i, 20 + i, 1); }
    for (const [nx, ny] of [[6, 22], [25, 22], [6, 41], [25, 41]]) px(g, PALETTE.slate, nx, ny, 1);
  } else if (kind === 'fence') {
    for (let p = 0; p < 3; p++) outline1px(g, 2 + p * 12, 8, 4, 32, PALETTE['wood-mid']);
    g.fillStyle = PALETTE['wood-mid'];
    g.fillRect(0, 14, 32, 3); g.fillRect(0, 26, 32, 3);
    g.fillStyle = PALETTE['wood-dark'];
    g.fillRect(0, 17, 32, 1); g.fillRect(0, 29, 32, 1);
    for (let i = 0; i < 10; i++) px(g, PALETTE['wood-dark'], rng.int(32), 14 + rng.int(3), 0.6);
  } else if (kind === 'pillar') {
    contactShadow(g, 16, 46);
    outline1px(g, 10, 8, 12, 38, PALETTE['stone-mid']);
    g.fillStyle = PALETTE['stone-light'];
    for (let y = 8; y < 46; y += 4) g.fillRect(11, y, 10, 1);
    g.fillStyle = PALETTE.slate;
    for (let y = 8; y < 46; y += 8) g.fillRect(10, y, 12, 1);
    g.globalAlpha = 0.7; g.fillStyle = PALETTE['stone-light'];
    g.fillRect(9, 8, 14, 3);
    g.globalAlpha = 1;
  } else if (kind === 'house') {
    contactShadow(g, 16, 46);
    // Walls: paper with wood-dark timber frame lines, 1px ink outline
    outline1px(g, 4, 24, 24, 22, PALETTE['paper']);
    // Timber frame: vertical lines at 1/3 and 2/3, horizontal at mid-height
    g.fillStyle = PALETTE['wood-dark'];
    g.fillRect(11, 24, 1, 22);
    g.fillRect(18, 24, 1, 22);
    g.fillRect(4, 34, 24, 1);
    // Roof: red or blue (deterministic per house), sloped top
    const useBlue = kind.length % 2 === 0;
    const roofCol = useBlue ? PALETTE.blue : PALETTE.red;
    const roofLite = useBlue ? PALETTE['blue-light'] : PALETTE['red-light'];
    for (let i = 0; i < 26; i++) {
      const rx = 3 + i;
      const ry = 23 - Math.floor(i / 2.6);
      px(g, roofCol, rx, ry, 1);
      px(g, roofCol, rx, ry + 1, 1);
    }
    // Roof edge highlight
    for (let i = 0; i < 24; i++) px(g, roofLite, 4 + i, 24 - Math.floor(i / 2.4), 0.7);
    // AO under eaves
    g.globalAlpha = 0.25;
    g.fillStyle = PALETTE.ink;
    g.fillRect(4, 24, 24, 2);
    g.globalAlpha = 1;
    // Door: 6×10 wood-dark with gold knob dot
    g.fillStyle = PALETTE['wood-dark'];
    g.fillRect(12, 36, 6, 10);
    px(g, PALETTE.gold, 16, 41, 1);
    // Window: 6×6 #1e3a52 with gold-light cross frame
    g.fillStyle = '#1e3a52';
    g.fillRect(7, 28, 6, 6);
    g.fillStyle = PALETTE['gold-light'];
    g.fillRect(9, 28, 1, 6);
    g.fillRect(10, 28, 1, 6);
    g.fillRect(7, 30, 6, 1);
    g.fillRect(7, 31, 6, 1);
    g.fillRect(7, 33, 6, 1);
  } else {
    contactShadow(g, 16, 46);
    outline1px(g, 6, 8, 20, 34, PALETTE['stone-mid']);
    crack(g, rng, 32, 48, PALETTE.ink, 8, 0.7);
  }
  return c;
}

// tiny local RNG (mulberry32) — kept here so textures.js imports only palette.js
function makeRngLike(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (n) => Math.floor(next() * n), chance: (p) => next() < p };
}

// animation hook: water/lava redraw at 10 fps (ART §2). Call from a scene's update(dt).
export function updateAnimated(t) {
  for (const tex of animated) {
    const img = tex.image;
    const g = img.getContext('2d');
    const kind = tex.__kind;
    if (!kind) continue;
    RECIPES[kind].draw(g, 32, 32, makeRngLike(hash(kind.length, 1, 99)), t);
    tex.needsUpdate = true;
  }
}