import * as THREE from 'three';
import { PALETTE } from './palette.js';

// ART §5: canvas 64x64, drawn once per character+expression at load and cached.
const W = 64, H = 64;
const HEAD_W = 24, HEAD_H = 26;      // ART §5 head shape: 24x26 px oval
const HEAD_X = (W - HEAD_W) / 2;     // 20
const HEAD_Y = 8;                    // rows 0-25 of the head sit here
const NECK_W = 8, NECK_H = 6;        // ART §5 neck 8x6 below the head
const INK = PALETTE.ink;

// Per-character spec from STORY.md "Portraits": {skin, hair, eye, outfit}.
// hairLong: loose back mass (Seryn shoulder-length, Vess top knot, Ilyra hood).
// mask: face hidden, only mouth visible (Compact soldier, The Courier).
const CAST = {
  seryn: { skin: '#C68642', hair: '#3B2B20', eye: '#D98E32', outfit: '#4A4A4F', hairLong: 1 },
  kestrel: { skin: '#E0AC69', hair: '#B5541E', eye: '#3E7C4F', outfit: '#3F5D3A', braid: 1 },
  marrow: { skin: '#8D5524', hair: '#1C1C1C', eye: '#5A3820', outfit: '#D8CBA4', temples: '#8A8F94' },
  ash: { skin: '#F1C27D', hair: '#4A1F1F', eye: '#FF7A29', outfit: '#2E2A28', soot: 1 },
  vess: { skin: '#A06B3E', hair: '#241E1B', eye: '#6E7B85', outfit: '#232323', knot: 1 },
  wren: { skin: '#E8B98B', hair: '#7A3B2E', eye: '#8A6B3F', outfit: '#3A5A8C', braids: 1 },
  draven: { skin: '#D9A066', hair: '#C9C4BC', eye: '#4A5560', outfit: '#3A3F45', moustache: '#C9C4BC' },
  ilyra: { skin: '#E3B587', hair: '#D8D4CC', eye: '#7FA3B8', outfit: '#2B2B30', hood: 1 },
  warden: { skin: '#7A756E', hair: '#4A453F', eye: '#FFF3D6', outfit: '#3F3A45', seams: '#FF5A1F', blocky: 1 },
  heslop: { skin: '#D9A87C', hair: '#E8E6E1', eye: '#8A8F94', outfit: '#5C4326', bun: 1 },
  tomas: { skin: '#C68642', hair: '#4A3524', eye: '#D98E32', outfit: '#A03A2E' },
  garren: { skin: '#B5764A', hair: '#9A948C', eye: '#5A3820', outfit: '#4A3524', bushy: 1 },
  courier: { skin: '#8D5524', hair: '#1C1C1C', eye: '#5A3820', outfit: '#3F5D3A', mask: 1 },
  soldier: { skin: '#1A1A1C', hair: '#4A4F55', eye: '#1A1A1C', outfit: '#3A3F45', mask: 1 },
};

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(mixRGB(rgb(a), rgb(b), t));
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

// ART §5 head shape: rows 0-8 full width, rows 9-17 taper 1 px per side, rows 18-25 taper 2 px.
function headRows() {
  const rows = [];
  for (let r = 0; r < HEAD_H; r++) {
    const taper = r <= 8 ? 0 : r <= 17 ? Math.floor((r - 8) / 9) : Math.floor((r - 8) / 9) + Math.floor((r - 17) / 8) * 1;
    rows.push([HEAD_X + taper, HEAD_W - taper * 2]);
  }
  return rows;
}

function drawFace(g, spec) {
  const rows = headRows();
  const light = shade(spec.skin, 'white');
  const dark = shade(spec.skin, 'ink');
  const [hx, hy] = [HEAD_X, HEAD_Y];
  rows.forEach(([x, w], r) => rect(g, spec.skin, x, hy + r, w, 1));

  // ART §5 shading: 4-tone, light from top-left (forehead/nose/cheek-left), dark jaw-right.
  rect(g, light, hx + 2, hy + 2, 6, 5);
  rect(g, light, hx + 4, hy + 13, 2, 2);
  rect(g, dark, hx + 18, hy + 9, 4, 13);
  rect(g, dark, hx + 3, hy + 22, 16, 3);

  // Neck 8x6 below the head, 1 px ink outline (ART §5).
  const nx = hx + (HEAD_W - NECK_W) / 2, ny = hy + HEAD_H;
  rect(g, INK, nx - 1, ny - 1, NECK_W + 2, NECK_H + 2);
  rect(g, shade(spec.skin, 'ink'), nx, ny, NECK_W, NECK_H);
}

function drawOutfit(g, spec) {
  // ART §5: collar rows 30-40 in the outfit hex + its light/dark tones, 1 px ink outline.
  const cy = 30, cx = 8, cw = 48, ch = 11;
  const dark = shade(spec.outfit, 'ink');
  rect(g, INK, cx - 1, cy - 1, cw + 2, 1);
  rect(g, INK, cx - 1, cy + ch, cw + 2, 1);
  rect(g, INK, cx - 1, cy - 1, 1, ch + 2);
  rect(g, INK, cx + cw, cy - 1, 1, ch + 2);
  rect(g, spec.outfit, cx, cy, cw, ch);
  rect(g, dark, cx, cy + ch - 3, cw, 3);
  rect(g, shade(spec.outfit, 'white'), cx, cy, cw, 2);
  rect(g, shade(spec.skin, 'ink'), cx + 20, cy, 8, 4);
}

function drawEyes(g, spec, expr, eyeRow) {
  // ART §5: eyes 6x4 each, 3 px gap, at row 12 (head-relative).
  const ew = 6, eh = 4, gap = 3;
  const total = ew * 2 + gap;
  const left = HEAD_X + (HEAD_W - total) / 2;
  const y = HEAD_Y + eyeRow;
  const iris = spec.eye;
  const closed = expr === 'hurt';
  const big = expr === 'surprise';
  for (let i = 0; i < 2; i++) {
    const x = left + i * (ew + gap);
    if (closed) {
      rect(g, INK, x, y + 2, ew, 1);
      continue;
    }
    const h = big ? eh + 2 : eh;
    rect(g, PALETTE.paper, x, y - (big ? 1 : 0), ew, h);
    rect(g, INK, x, y - (big ? 1 : 0), ew, 1); // lash line
    const iw = big ? 5 : 3;
    const ix = x + (ew - iw) / 2, iy = y + (h - iw) / 2 - (big ? 1 : 0);
    rect(g, iris, ix, iy, iw, iw);
    rect(g, INK, ix + (iw - 1) / 2, iy + (iw - 1) / 2, 1, 1); // pupil
    rect(g, PALETTE.white, ix, iy, 1, 1);                     // glint top-left
  }
}

function drawBrows(g, spec, expr) {
  // ART §5: brow 4x1 ink at row 9, angled per expression.
  const by = HEAD_Y + 9;
  const left = HEAD_X + 6, right = HEAD_X + HEAD_W - 10;
  const inDown = expr === 'angry';   // brows angled in
  const outDown = expr === 'sad';    // brows angled out
  const flat = expr === 'surprise' || expr === 'hurt';
  rect(g, INK, left, by + (inDown ? 1 : 0), 4, 1);
  rect(g, INK, right, by + (inDown ? 1 : 0), 4, 1);
  if (inDown) { rect(g, INK, left + 3, by, 1, 1); rect(g, INK, right, by, 1, 1); }
  if (outDown) { rect(g, INK, left, by, 1, 1); rect(g, INK, right + 3, by, 1, 1); }
  if (flat) { rect(g, INK, left, by - 1, 4, 1); rect(g, INK, right, by - 1, 4, 1); }
}

function drawMouth(g, spec, expr) {
  // ART §5: mouths sit at row 18, 6 px wide, centred.
  const mx = HEAD_X + (HEAD_W - 6) / 2, my = HEAD_Y + 18;
  const dark = shade(spec.skin, 'ink');
  rect(g, dark, mx, my, 6, 1);
  if (expr === 'smile') { rect(g, INK, mx, my - 1, 1, 1); rect(g, INK, mx + 5, my - 1, 1, 1); }
  if (expr === 'angry') { rect(g, INK, mx + 1, my + 1, 4, 1); }
  if (expr === 'sad') { rect(g, INK, mx + 1, my + 1, 1, 1); rect(g, INK, mx + 4, my + 1, 1, 1); rect(g, PALETTE['water-light'], mx - 3, my + 1, 1, 1); }
  if (expr === 'hurt') { rect(g, INK, mx + 2, my, 2, 2); }
  if (expr === 'surprise') { rect(g, INK, mx + 2, my - 1, 2, 3); }
}

function drawBackHair(g, spec) {
  // ART §5: long hair adds a back-mass silhouette behind the head (rows 4-30, 6 px wider).
  if (!spec.hairLong) return;
  const hy = HEAD_Y;
  rect(g, INK, HEAD_X - 3, hy + 4, HEAD_W + 6, 24);
  rect(g, spec.hair, HEAD_X - 2, hy + 5, HEAD_W + 4, 22);
}

function drawHair(g, spec) {
  // ART §5: 3-5 clusters, 2 px strokes in the hair hex, 1 px ink outline, one lightened strand.
  const hair = spec.hair;
  const hi = mix(hair, PALETTE.white, 0.3);
  const hy = HEAD_Y;
  rect(g, INK, HEAD_X - 1, hy - 1, HEAD_W + 2, 12);
  rect(g, hair, HEAD_X, hy, HEAD_W, 11);
  rect(g, hi, HEAD_X + 4, hy + 1, 6, 2);            // 2 px highlight strand
  rect(g, hair, HEAD_X + 2, hy + 10, 4, 2);         // fringe strand
  rect(g, hair, HEAD_X + 17, hy + 10, 4, 2);
  if (spec.braid) { rect(g, hair, HEAD_X + HEAD_W, hy + 6, 4, 10); rect(g, hi, HEAD_X + HEAD_W + 1, hy + 8, 2, 4); }
  if (spec.braids) { rect(g, hair, HEAD_X - 2, hy + 6, 3, 8); rect(g, hair, HEAD_X + HEAD_W - 1, hy + 6, 3, 8); }
  if (spec.knot) { rect(g, INK, HEAD_X + 8, hy - 4, 8, 4); rect(g, hair, HEAD_X + 9, hy - 3, 6, 3); }
  if (spec.bun) { rect(g, INK, HEAD_X + 7, hy - 4, 10, 5); rect(g, hair, HEAD_X + 8, hy - 3, 8, 3); }
  if (spec.bushy) { rect(g, INK, HEAD_X - 3, hy - 2, HEAD_W + 6, 8); rect(g, hair, HEAD_X - 2, hy - 1, HEAD_W + 4, 6); }
  if (spec.hood) { rect(g, INK, HEAD_X - 3, hy - 2, HEAD_W + 6, 20); rect(g, spec.hair, HEAD_X - 2, hy - 1, HEAD_W + 4, 18); rect(g, shade(spec.hair, 'ink'), HEAD_X + 2, hy + 2, HEAD_W - 4, 12); }
  if (spec.moustache) { rect(g, INK, HEAD_X + 8, HEAD_Y + 21, 8, 2); rect(g, spec.moustache, HEAD_X + 9, HEAD_Y + 21, 6, 1); }
  if (spec.temples) { rect(g, spec.temples, HEAD_X, hy + 6, 3, 5); rect(g, spec.temples, HEAD_X + HEAD_W - 3, hy + 6, 3, 5); }
  if (spec.soot) { rect(g, shade(PALETTE.ink, 'white'), HEAD_X + 3, HEAD_Y + 15, 3, 2); rect(g, shade(PALETTE.ink, 'white'), HEAD_X + 16, HEAD_Y + 15, 3, 2); }
  if (spec.seams) { rect(g, spec.seams, HEAD_X + 4, hy + 14, 1, 8); rect(g, spec.seams, HEAD_X + 19, hy + 14, 1, 8); }
}

function drawMask(g, spec, expr) {
  // STORY.md: face entirely in shadow, only the mouth visible. Jaw drops for surprise.
  const mx = HEAD_X + (HEAD_W - 6) / 2, my = HEAD_Y + 18 + (expr === 'surprise' ? 2 : 0);
  rect(g, INK, mx - 1, my - 1, 8, expr === 'angry' ? 3 : 4);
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
  else { drawEyes(g, spec, expr, 12); drawBrows(g, spec, expr); drawMouth(g, spec, expr); drawHair(g, spec); }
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