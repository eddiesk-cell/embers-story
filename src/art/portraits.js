import * as THREE from 'three';
import { PALETTE } from './palette.js';

// ART §5: 64x64 canvas, drawn once per character+expression at load and cached.
const W = 64, H = 64;
const HEAD_W = 24, HEAD_H = 26, HEAD_X = 20, HEAD_Y = 8;
const NECK_W = 8, NECK_H = 6;
const INK = PALETTE.ink;

// Per-character spec from STORY.md: {skin, hair, eye, outfit}.
// hairLong: back mass rows 4-30, 6 px wider. mask: only mouth visible.
const CAST = {
  seryn: { skin: '#C68642', hair: '#3B2B20', eye: '#D98E32', outfit: '#4A4A4F', hairLong: 1 },
  kestrel: { skin: '#E0AC69', hair: '#B5541E', eye: '#3E7C4F', outfit: '#3F5D3A', braid: 1 },
  marrow: { skin: '#8D5524', hair: '#1C1C1C', eye: '#5A3820', outfit: '#D8CBA4', temples: '#8A8F94' },
  ash: { skin: '#F1C27D', hair: '#4A1F1F', eye: '#FF7A29', outfit: '#2E2A28', soot: 1 },
  vess: { skin: '#A06B3E', hair: '#241E1B', eye: '#6E7B85', outfit: '#232323', knot: 1 },
  wren: { skin: '#E8B98B', hair: '#7A3B2E', eye: '#8A6B3F', outfit: '#3A5A8C', braids: 1 },
  draven: { skin: '#D9A066', hair: '#C9C4BC', eye: '#4A5560', outfit: '#3A3F45', moustache: 1 },
  ilyra: { skin: '#E3B587', hair: '#D8D4CC', eye: '#7FA3B8', outfit: '#2B2B30', hood: 1 },
  warden: { skin: '#7A756E', hair: '#4A453F', eye: '#FFF3D6', outfit: '#3F3A45', seams: '#FF5A1F' },
  heslop: { skin: '#D9A87C', hair: '#E8E6E1', eye: '#8A8F94', outfit: '#5C4326', bun: 1 },
  tomas: { skin: '#C68642', hair: '#4A3524', eye: '#D98E32', outfit: '#A03A2E' },
  garren: { skin: '#B5764A', hair: '#9A948C', eye: '#5A3820', outfit: '#4A3524', bushy: 1 },
  courier: { skin: '#8D5524', hair: '#1C1C1C', eye: '#5A3820', outfit: '#3F5D3A', mask: 1 },
  soldier: { skin: '#1A1A1C', hair: '#4A4F55', eye: '#1A1A1C', outfit: '#3A3F45', mask: 1 },
};

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixRGB = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const shadeCache = new Map();
function shade(base, f) {
  const key = base + '|' + f;
  if (!shadeCache.has(key)) shadeCache.set(key, hex(mixRGB(rgb(base), f === 'white' ? rgb(PALETTE.white) : rgb(INK), 0.25)));
  return shadeCache.get(key);
}

function rect(g, col, x, y, w, h) {
  g.fillStyle = col;
  g.fillRect(x | 0, y | 0, w | 0, h | 0);
}

// ART §5: 24x26 oval, rows 0-8 full width, 9-17 taper 1 px/side, 18-25 taper 2 px/side.
function headRows() {
  const rows = [];
  for (let r = 0; r < HEAD_H; r++) {
    const taper = r <= 8 ? 0 : r <= 17 ? 1 : 2;
    rows.push([HEAD_X + taper, HEAD_W - taper * 2]);
  }
  return rows;
}

function drawFace(g, spec) {
  const rows = headRows();
  const light = shade(spec.skin, 'white');
  const dark = shade(spec.skin, 'ink');
  const [hx, hy] = [HEAD_X, HEAD_Y];

  // 1 px ink outline all around: draw the shape 1 px larger in ink first.
  rows.forEach(([x, w], r) => {
    rect(g, INK, x - 1, hy + r - 1, w + 2, 3);
  });
  rows.forEach(([x, w], r) => rect(g, spec.skin, x, hy + r, w, 1));

  // ART §5 shading: 4-tone, light top-left (forehead/nose/cheek-left), dark jaw-right/under-hair.
  rect(g, light, hx + 3, hy + 2, 8, 6);        // forehead
  rect(g, light, hx + 10, hy + 14, 4, 6);      // nose / cheek-left band
  rect(g, dark, hx + 16, hy + 9, 6, 14);       // jaw-right
  rect(g, dark, hx + 6, hy + 21, 12, 4);       // under-hair / chin shadow

  // Neck 8x6 below the head, 1 px ink outline.
  const nx = hx + (HEAD_W - NECK_W) / 2, ny = hy + HEAD_H;
  rect(g, INK, nx - 1, ny, NECK_W + 2, NECK_H + 1);
  rect(g, shade(spec.skin, 'ink'), nx, ny, NECK_W, NECK_H);
}

function drawOutfit(g, spec) {
  // ART §5: collar rows 30-40, outfit hex + light/dark tones, 1 px ink outline, within shoulders.
  const cx = 12, cw = 40, cy = 30, ch = 11;
  const dark = shade(spec.outfit, 'ink');
  rect(g, INK, cx - 1, cy - 1, cw + 2, ch + 2);
  rect(g, spec.outfit, cx, cy, cw, ch);
  rect(g, shade(spec.outfit, 'white'), cx, cy, cw, 2);
  rect(g, dark, cx, cy + ch - 3, cw, 3);
  rect(g, shade(spec.skin, 'ink'), cx + 16, cy, 8, 3); // neck shadow under chin
}

function drawEyes(g, spec, expr) {
  // ART §5: 6x4 each, 3 px gap, row 12. paper sclera, 3x3 iris, 1 px pupil,
  // 1 px white glint top-left of iris, 1 px ink lash above.
  const ew = 6, eh = 4, gap = 3;
  const left = HEAD_X + (HEAD_W - (ew * 2 + gap)) / 2;
  const y = HEAD_Y + 12;
  for (let i = 0; i < 2; i++) {
    const x = left + i * (ew + gap);
    if (expr === 'hurt') { rect(g, INK, x, y + 1, ew, 1); continue; }
    const h = expr === 'surprise' ? eh + 2 : eh;
    const yy = expr === 'surprise' ? y - 2 : y;
    rect(g, INK, x, yy, ew, 1);                    // lash line
    rect(g, PALETTE.paper, x, yy + 1, ew, h - 1);  // sclera
    const iw = expr === 'surprise' ? 4 : 3;
    const ix = x + (ew - iw) / 2 | 0, iy = yy + 1 + ((h - 1) - iw) / 2 | 0;
    rect(g, spec.eye, ix, iy, iw, iw);             // iris
    rect(g, INK, ix + (iw >> 1), iy + (iw >> 1), 1, 1);  // pupil
    rect(g, PALETTE.white, ix, iy, 1, 1);          // glint top-left
  }
}

function drawBrows(g, spec, expr) {
  // ART §5: brow 4x1 ink at row 9, angled per expression.
  const by = HEAD_Y + 9;
  const left = HEAD_X + 5, right = HEAD_X + HEAD_W - 9;
  if (expr === 'angry') {
    rect(g, INK, left + 1, by, 3, 1); rect(g, INK, left + 4, by + 1, 1, 1);
    rect(g, INK, right, by + 1, 1, 1); rect(g, INK, right + 1, by, 3, 1);
  } else if (expr === 'sad') {
    rect(g, INK, left, by + 1, 1, 1); rect(g, INK, left + 1, by, 3, 1);
    rect(g, INK, right, by, 3, 1); rect(g, INK, right + 3, by + 1, 1, 1);
  } else {
    rect(g, INK, left, by, 4, 1); rect(g, INK, right, by, 4, 1);
  }
}

function drawMouth(g, spec, expr) {
  // ART §5: mouths at row 18, 6 px wide, centred.
  const mx = HEAD_X + (HEAD_W - 6) / 2, my = HEAD_Y + 18;
  const dark = shade(spec.skin, 'ink');
  if (expr === 'neutral') { rect(g, dark, mx + 1, my, 4, 1); return; }
  if (expr === 'smile') { rect(g, dark, mx + 1, my, 4, 1); rect(g, INK, mx, my - 1, 1, 1); rect(g, INK, mx + 5, my - 1, 1, 1); return; }
  if (expr === 'angry') { rect(g, dark, mx + 1, my, 4, 1); rect(g, INK, mx, my - 1, 1, 1); rect(g, INK, mx + 5, my - 1, 1, 1); return; }
  if (expr === 'sad') {
    rect(g, dark, mx + 1, my, 4, 1); rect(g, INK, mx, my + 1, 1, 1); rect(g, INK, mx + 5, my + 1, 1, 1);
    rect(g, PALETTE['water-light'], mx - 2, my + 1, 1, 1); // tear dot
    return;
  }
  if (expr === 'hurt') { rect(g, INK, mx + 2, my, 2, 2); return; }
  if (expr === 'surprise') { rect(g, INK, mx + 2, my - 1, 2, 3); }
}

function drawBackHair(g, spec) {
  // ART §5: long hair back mass rows 4-30, 6 px wider than the face.
  if (!spec.hairLong) return;
  rect(g, INK, HEAD_X - 4, HEAD_Y - 4, HEAD_W + 8, 30);
  rect(g, spec.hair, HEAD_X - 3, HEAD_Y - 3, HEAD_W + 6, 28);
}

function drawHair(g, spec) {
  // ART §5: 3-5 clusters of 2 px strokes, base mass rows 0-11 + temples,
  // 1-2 fringe strands over the forehead, 1 px ink outline, one 2 px highlight strand.
  const hair = spec.hair;
  const hi = hex(mixRGB(rgb(hair), rgb(PALETTE.white), 0.3)); // hair 70% + white 30%
  const hy = HEAD_Y;
  const rows = headRows();

  // Base mass: rows 0-11 of the head, outlined, plus temple side masses.
  for (let r = 0; r <= 11; r++) {
    const [x, w] = rows[r];
    rect(g, hair, x, hy + r, w, 1);
  }
  rect(g, INK, HEAD_X - 1, hy - 1, HEAD_W + 2, 2);
  rect(g, INK, HEAD_X - 1, hy - 1, 1, 13);
  rect(g, INK, HEAD_X + HEAD_W, hy - 1, 1, 13);
  rect(g, hair, HEAD_X, hy + 7, 3, 6);                   // left temple
  rect(g, hair, HEAD_X + HEAD_W - 3, hy + 7, 3, 6);      // right temple

  // Fringe strands over the forehead (rows 10-12).
  rect(g, hair, HEAD_X + 4, hy + 10, 2, 3);
  rect(g, hair, HEAD_X + 13, hy + 10, 2, 3);
  rect(g, INK, HEAD_X + 6, hy + 10, 1, 3);
  rect(g, INK, HEAD_X + 15, hy + 10, 1, 3);

  // One 2 px highlight strand.
  rect(g, hi, HEAD_X + 6, hy + 2, 2, 6);

  // Character extras.
  if (spec.braid) { rect(g, INK, HEAD_X + HEAD_W, hy + 6, 5, 12); rect(g, hair, HEAD_X + HEAD_W + 1, hy + 7, 3, 10); rect(g, hi, HEAD_X + HEAD_W + 1, hy + 9, 1, 4); }
  if (spec.braids) {
    rect(g, INK, HEAD_X - 3, hy + 8, 4, 10); rect(g, hair, HEAD_X - 2, hy + 9, 2, 8);
    rect(g, INK, HEAD_X + HEAD_W - 1, hy + 8, 4, 10); rect(g, hair, HEAD_X + HEAD_W, hy + 9, 2, 8);
  }
  if (spec.knot) { rect(g, INK, HEAD_X + 7, hy - 5, 10, 6); rect(g, hair, HEAD_X + 8, hy - 4, 8, 4); }
  if (spec.bun) { rect(g, INK, HEAD_X + 7, hy - 5, 10, 6); rect(g, hair, HEAD_X + 8, hy - 4, 8, 4); }
  if (spec.bushy) { rect(g, INK, HEAD_X - 3, hy - 3, HEAD_W + 6, 10); rect(g, hair, HEAD_X - 2, hy - 2, HEAD_W + 4, 8); rect(g, hi, HEAD_X + 4, hy - 1, 2, 4); }
  if (spec.hood) {
    rect(g, INK, HEAD_X - 4, hy - 3, HEAD_W + 8, 22);
    rect(g, hair, HEAD_X - 3, hy - 2, HEAD_W + 6, 20);
    rect(g, shade(spec.hair, 'ink'), HEAD_X + 3, hy + 1, HEAD_W - 6, 12);
  }
  if (spec.moustache) { rect(g, INK, HEAD_X + 7, hy + 20, 10, 3); rect(g, shade(hair, 'white'), HEAD_X + 8, hy + 21, 8, 1); }
  if (spec.temples) { rect(g, spec.temples, HEAD_X, hy + 5, 3, 7); rect(g, spec.temples, HEAD_X + HEAD_W - 3, hy + 5, 3, 7); }
  if (spec.soot) { rect(g, shade(PALETTE.ink, 'white'), HEAD_X + 4, hy + 16, 3, 2); rect(g, shade(PALETTE.ink, 'white'), HEAD_X + 15, hy + 16, 3, 2); }
  if (spec.seams) { rect(g, spec.seams, HEAD_X + 5, hy + 14, 1, 9); rect(g, spec.seams, HEAD_X + 18, hy + 14, 1, 9); }
}

function drawMask(g, spec, expr) {
  // Masked face: shadow, only the mouth visible.
  const mx = HEAD_X + (HEAD_W - 6) / 2, my = HEAD_Y + 18 + (expr === 'surprise' ? 2 : 0);
  rect(g, INK, mx - 1, my - 1, 8, 4);
  rect(g, shade(spec.skin, 'white'), mx, my, 6, expr === 'angry' ? 1 : 2);
}

function draw(spec, expr) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawBackHair(g, spec);
  drawFace(g, spec);
  drawOutfit(g, spec);
  if (spec.mask) { drawHair(g, spec); drawMask(g, spec, expr); }
  else { drawEyes(g, spec, expr); drawBrows(g, spec, expr); drawMouth(g, spec, expr); drawHair(g, spec); }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const cache = new Map();

export function portrait(charId, expression = 'neutral') {
  const key = `${charId}|${expression}`;
  if (!cache.has(key)) cache.set(key, draw(CAST[charId] || CAST.seryn, expression));
  return cache.get(key);
}