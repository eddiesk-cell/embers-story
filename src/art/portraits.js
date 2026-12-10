import * as THREE from 'three';
import { PALETTE } from './palette.js';

// ART §5: 64x64 canvas, drawn once per character+expression at load and cached.
const W = 64, H = 64;
// Reviewer spec (pass 2): head mask x 20..43, y 8..33 (24x26).
const HEAD_X = 20, HEAD_Y = 8, HEAD_W = 24, HEAD_H = 26;
// Inset per side per row (row 0 = y 8): 4,2,1, then 0 rows 3-12, 1 rows 13-15,
// 2 rows 16-17, 3 rows 18-19, 4 rows 20-21, then 5,6,7,8 for rows 22-25.
const INSETS = [4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8];
const NECK = { x: 28, y: 34, w: 8, h: 6 }; // x 28..35, y 34..39, skin-dark
// Shoulders/collar: x 14..49 at y 40, widening 1 px/side/row to x 10..53 (y 40..49).
const COLLAR_TOP = 40, COLLAR_BOTTOM = 49;

// Per-character spec from STORY.md: {skin, hair, eye, outfit}.
// hairLong: back mass rows 4 -> y 44, 3 px wider each side. mask: only mouth visible.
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

// Enemy faces (turn bar): colours and headgear taken from the 3D figures
// src/render/figures/foes.js and beasts.js, so a chip matches the unit on the board.
// None is a hero: all are masked, hooded or veiled.
const FOES = {
  'compact-soldier': { skin: '#5A5359', hair: '#7A7A7A', eye: '#C85454', outfit: '#6A6171', helm: 1, kettle: 1 },
  'compact-crossbow': { skin: '#6A6157', hair: '#5A4A3A', eye: '#C85454', outfit: '#6E684F', hood: 1 },
  'compact-war-priest': { skin: '#7A6C5C', hair: '#8A7A6A', eye: '#D0A030', outfit: '#836F5A', helm: 1, halo: 1 },
  'cinder-knight': { skin: '#5A3B3B', hair: '#3A2A2A', eye: '#FF6A00', outfit: '#6A4A4A', helm: 1, visor: '#FF6A00' },
  'sister-ilyra': { skin: '#8A6A6A', hair: '#6A4A4A', eye: '#7FA3B8', outfit: '#966F6F', veil: 1 },
  'emberwolf': { skin: '#4C4458', hair: '#4C4458', eye: '#FFA02E', outfit: '#4C4458', beast: 1 },
  'moss-toad': { skin: '#41634A', hair: '#2A4430', eye: '#FFD766', outfit: '#41634A', beast: 1, toad: 1 },
  'ash-wraith': { skin: '#5C5670', hair: '#3A3444', eye: '#EFE6D8', outfit: '#5C5670', hood: 1, veil: 1, eyes: 1 },
  'bridge-troll': { skin: '#6A5038', hair: '#4A3428', eye: '#B03030', outfit: '#6A5038', beast: 1, tusks: 1 },
  'ember-sentinel': { skin: '#5C5670', hair: '#5C5670', eye: '#FFA02E', outfit: '#5C5670', helm: 1, seams: '#FF6A00' },
  'hollow-warden': { skin: '#5A1408', hair: '#3A1408', eye: '#FFA02E', outfit: '#C23C14', helm: 1, crown: 1, seams: '#FFA02E' },
};

// Battle unit ids carry a spawn suffix ("cinder-knight-1"); strip it to find the face.
function specOf(charId) {
  if (CAST[charId]) return CAST[charId];
  const foe = FOES[charId] || FOES[charId.replace(/-\d+$/, '')];
  return foe || null;
}

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixRGB = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const shadeCache = new Map();
function shade(base, f) {
  const key = base + '|' + f;
  if (!shadeCache.has(key)) shadeCache.set(key, hex(mixRGB(rgb(base), f === 'white' ? rgb(PALETTE.white) : rgb(PALETTE.ink), 0.25)));
  return shadeCache.get(key);
}

function rect(g, col, x, y, w, h) {
  g.fillStyle = col;
  g.fillRect(x | 0, y | 0, w | 0, h | 0);
}

// Reviewer spec: head mask x 20..43, y 8..33 (24x26) with per-row insets; the chin
// is the 8 px row at y 33. Returns per-row [x0, w].
function headRows() {
  return INSETS.map((ins, r) => [HEAD_X + ins, HEAD_W - ins * 2]);
}

function drawFace(g, spec) {
  const rows = headRows();
  const light = shade(spec.skin, 'white');
  const dark = shade(spec.skin, 'ink');

  // 1 px ink outline round the mask: draw the shape 1 px larger in ink first.
  rows.forEach(([x, w], r) => rect(g, PALETTE.ink, x - 1, HEAD_Y + r - 1, w + 2, 3));
  rows.forEach(([x, w], r) => rect(g, spec.skin, x, HEAD_Y + r, w, 1));

  // Shading: right 3 px of each row skin-dark; forehead rows 3-6 skin-light
  // (light from top-left). No full-width under-hair bar — it read as a band.
  rows.forEach(([x, w], r) => {
    if (w > 0) rect(g, dark, x + w - 3, HEAD_Y + r, Math.min(3, w), 1);
    if (r >= 3 && r <= 6) rect(g, light, x, HEAD_Y + r, Math.ceil(w / 2), 1);
  });
  rect(g, light, 31, 21, 2, 3);            // nose
}

function drawNeck(g, spec) {
  // Neck x 28..35, y 34..39, skin-dark, 1 px ink outline.
  rect(g, PALETTE.ink, NECK.x - 1, NECK.y - 1, NECK.w + 2, NECK.h + 2);
  rect(g, shade(spec.skin, 'ink'), NECK.x, NECK.y, NECK.w, NECK.h);
}

function drawOutfit(g, spec) {
  // Shoulders/collar: x 14..49 at y 40, widening 1 px/side/row to x 10..53,
  // cloth colours, 1 px ink outline. Nothing drawn over the head mask below the hair.
  const cloth = spec.outfit;
  const light = shade(cloth, 'white');
  const dark = shade(cloth, 'ink');
  // Ink outline first (1 px larger on all sides).
  for (let y = COLLAR_TOP - 1; y <= COLLAR_BOTTOM + 1; y++) {
    const t = Math.min(Math.max(y - COLLAR_TOP, 0), COLLAR_BOTTOM - COLLAR_TOP);
    rect(g, PALETTE.ink, 14 - t - 1, y, 36 + t * 2 + 2, 1);
  }
  for (let y = COLLAR_TOP; y <= COLLAR_BOTTOM; y++) {
    const t = y - COLLAR_TOP;
    const x0 = 14 - t, w = 36 + t * 2;
    rect(g, cloth, x0, y, w, 1);
    rect(g, light, x0, y, w, 1);        // top row lit
    rect(g, dark, x0 + w - 3, y, 3, 1); // right 3 px shaded
  }
  rect(g, dark, 14, COLLAR_TOP + 1, 36, 1); // collar seam
  rect(g, dark, 26, COLLAR_TOP + 2, 12, 1); // collar line
  rect(g, dark, 30, COLLAR_TOP + 3, 1, COLLAR_BOTTOM - COLLAR_TOP - 2); // fold
}

function drawEyes(g, spec, expr) {
  // Eyes 5x4 each, 5 px gap, row 12 (y 20): lid line over a white sliver, no box,
  // so skin shows between them (no spectacle bridge).
  const ew = 5, eh = 4, gap = 5;
  const left = HEAD_X + (HEAD_W - (ew * 2 + gap)) / 2;
  const y = HEAD_Y + 12;
  for (let i = 0; i < 2; i++) {
    const x = left + i * (ew + gap);
    if (expr === 'hurt') { rect(g, PALETTE.ink, x, y + 1, ew, 1); continue; }
    const h = expr === 'surprise' ? eh + 2 : eh;
    const yy = expr === 'surprise' ? y - 2 : y;
    rect(g, PALETTE.ink, x, yy, ew, 1);                    // upper lid line
    rect(g, PALETTE.paper, x, yy + 1, ew - 1, h - 2);      // sclera sliver
    rect(g, PALETTE.ink, x, yy + h - 1, ew - 1, 1);        // lower lid line
    const iw = expr === 'surprise' ? 3 : 2;
    const ix = x + 1 + ((ew - 1 - iw) / 2) | 0, iy = yy + 1 + (((h - 2) - iw) / 2) | 0;
    rect(g, spec.eye, ix, iy, iw, iw);                     // iris
    rect(g, PALETTE.ink, ix + (iw >> 1), iy + (iw >> 1), 1, 1);  // pupil
    rect(g, PALETTE.white, ix, iy, 1, 1);                  // glint top-left
  }
}

function drawBrows(g, spec, expr) {
  // Brows 4x1 at row 9 (y 17) above each eye, angled per expression.
  const by = HEAD_Y + 9;
  const left = HEAD_X + 5, right = HEAD_X + HEAD_W - 9;
  if (expr === 'angry') {
    rect(g, PALETTE.ink, left + 1, by, 3, 1); rect(g, PALETTE.ink, left + 4, by + 1, 1, 1);
    rect(g, PALETTE.ink, right, by + 1, 1, 1); rect(g, PALETTE.ink, right + 1, by, 3, 1);
  } else if (expr === 'sad') {
    rect(g, PALETTE.ink, left, by + 1, 1, 1); rect(g, PALETTE.ink, left + 1, by, 3, 1);
    rect(g, PALETTE.ink, right, by, 3, 1); rect(g, PALETTE.ink, right + 3, by + 1, 1, 1);
  } else {
    rect(g, PALETTE.ink, left, by, 4, 1); rect(g, PALETTE.ink, right, by, 4, 1);
  }
}

function drawMouth(g, spec, expr) {
  // Mouth 6 px wide at row 18 (y 26), centred, per expression.
  const mx = HEAD_X + (HEAD_W - 6) / 2, my = HEAD_Y + 18;
  const dark = shade(spec.skin, 'ink');
  if (expr === 'neutral') { rect(g, dark, mx + 1, my, 4, 1); return; }
  if (expr === 'smile') { rect(g, dark, mx + 1, my, 4, 1); rect(g, PALETTE.ink, mx, my - 1, 1, 1); rect(g, PALETTE.ink, mx + 5, my - 1, 1, 1); return; }
  if (expr === 'angry') { rect(g, dark, mx + 1, my, 4, 1); rect(g, PALETTE.ink, mx, my - 1, 1, 1); rect(g, PALETTE.ink, mx + 5, my - 1, 1, 1); return; }
  if (expr === 'sad') {
    rect(g, dark, mx + 1, my, 4, 1); rect(g, PALETTE.ink, mx, my + 1, 1, 1); rect(g, PALETTE.ink, mx + 5, my + 1, 1, 1);
    rect(g, PALETTE['water-light'], mx - 2, my + 1, 1, 1); // tear dot
    return;
  }
  if (expr === 'hurt') { rect(g, PALETTE.ink, mx + 2, my, 2, 2); return; }
  if (expr === 'surprise') { rect(g, PALETTE.ink, mx + 2, my - 1, 2, 3); }
}

function drawBackHair(g, spec) {
  // Long-haired characters: back mass behind the head from row 4 to y 44,
  // 3 px wider each side than the head mask (x 17..46), 1 px ink outline.
  if (!spec.hairLong) return;
  const x0 = HEAD_X - 3, w = HEAD_W + 6, y0 = HEAD_Y + 4, y1 = 44;
  rect(g, PALETTE.ink, x0 - 1, y0 - 1, w + 2, y1 - y0 + 2);
  rect(g, spec.hair, x0, y0, w, y1 - y0);
  rect(g, shade(spec.hair, 'ink'), x0 + w - 4, y0, 4, y1 - y0);
}

function drawHair(g, spec) {
  // Reviewer spec: mass over rows 0-7 of the head mask, 1 px wider each side;
  // temples: outer 3 px each side down to row 14; fringe: three 2 px strands
  // from row 7 to row 10 at head x +5, +11, +16; 3 darker 2 px diagonal strokes
  // inside the mass; one 2 px highlight strand (hair 70% + white 30%) along row 2
  // from x +6 to +14; 1 px ink outline.
  const hair = spec.hair;
  const hi = hex(mixRGB(rgb(hair), rgb(PALETTE.white), 0.3)); // 70% hair, 30% white
  const rows = headRows();
  const hy = HEAD_Y;

  // Mass over rows 0-7, 1 px wider than the head each side (drawn as ink first
  // so the 1 px outline falls outside it).
  for (let r = 0; r <= 7; r++) {
    const [x, w] = rows[r];
    rect(g, PALETTE.ink, x - 2, hy + r - 1, w + 4, 3);
  }
  for (let r = 0; r <= 7; r++) {
    const [x, w] = rows[r];
    rect(g, hair, x - 1, hy + r, w + 2, 1);
  }
  // Temples: outer 3 px each side down to row 14, ink-outlined.
  rect(g, PALETTE.ink, HEAD_X - 2, hy, 4, 15);
  rect(g, PALETTE.ink, HEAD_X + HEAD_W - 1, hy, 4, 15);
  rect(g, hair, HEAD_X - 1, hy, 3, 14);
  rect(g, hair, HEAD_X + HEAD_W - 2, hy, 3, 14);

  // Fringe: three strands at head x +5, +11, +16, 2 px wide from row 7 tapering
  // to 1 px at row 10, stopping above the brow line. No ink inside the face.
  [5, 11, 16].forEach((dx) => {
    rect(g, hair, HEAD_X + dx, hy + 7, 2, 2);
    rect(g, hair, HEAD_X + dx, hy + 9, 1, 1);
  });

  // 3 darker 2 px diagonal strokes inside the mass.
  const darker = shade(hair, 'ink');
  rect(g, darker, HEAD_X + 4, hy + 2, 2, 2);
  rect(g, darker, HEAD_X + 9, hy + 3, 2, 2);
  rect(g, darker, HEAD_X + 14, hy + 2, 2, 2);

  // Highlight: three short strokes of different lengths, off-centre, stepping
  // with the head curve (70% hair + 30% white).
  rect(g, hi, HEAD_X + 5, hy + 3, 4, 1);
  rect(g, hi, HEAD_X + 12, hy + 2, 6, 1);
  rect(g, hi, HEAD_X + 17, hy + 4, 3, 1);

  // Character extras.
  if (spec.braid) { rect(g, PALETTE.ink, HEAD_X + HEAD_W, hy + 6, 5, 12); rect(g, hair, HEAD_X + HEAD_W + 1, hy + 7, 3, 10); rect(g, hi, HEAD_X + HEAD_W + 1, hy + 9, 1, 4); }
  if (spec.braids) {
    rect(g, PALETTE.ink, HEAD_X - 3, hy + 8, 4, 10); rect(g, hair, HEAD_X - 2, hy + 9, 2, 8);
    rect(g, PALETTE.ink, HEAD_X + HEAD_W - 1, hy + 8, 4, 10); rect(g, hair, HEAD_X + HEAD_W, hy + 9, 2, 8);
  }
  if (spec.knot) { rect(g, PALETTE.ink, HEAD_X + 7, hy - 5, 10, 6); rect(g, hair, HEAD_X + 8, hy - 4, 8, 4); }
  if (spec.bun) { rect(g, PALETTE.ink, HEAD_X + 7, hy - 5, 10, 6); rect(g, hair, HEAD_X + 8, hy - 4, 8, 4); }
  if (spec.bushy) { rect(g, PALETTE.ink, HEAD_X - 3, hy - 3, HEAD_W + 6, 10); rect(g, hair, HEAD_X - 2, hy - 2, HEAD_W + 4, 8); rect(g, hi, HEAD_X + 4, hy - 1, 2, 4); }
  if (spec.hood) {
    rect(g, PALETTE.ink, HEAD_X - 4, hy - 3, HEAD_W + 8, 22);
    rect(g, hair, HEAD_X - 3, hy - 2, HEAD_W + 6, 20);
    rect(g, shade(spec.hair, 'ink'), HEAD_X + 3, hy + 1, HEAD_W - 6, 12);
  }
  if (spec.moustache) { rect(g, PALETTE.ink, HEAD_X + 7, hy + 20, 10, 3); rect(g, shade(hair, 'white'), HEAD_X + 8, hy + 21, 8, 1); }
  if (spec.temples) { rect(g, spec.temples, HEAD_X, hy + 5, 3, 7); rect(g, spec.temples, HEAD_X + HEAD_W - 3, hy + 5, 3, 7); }
  if (spec.soot) { rect(g, shade(PALETTE.ink, 'white'), HEAD_X + 4, hy + 16, 3, 2); rect(g, shade(PALETTE.ink, 'white'), HEAD_X + 15, hy + 16, 3, 2); }
  if (spec.seams) { rect(g, spec.seams, HEAD_X + 5, hy + 14, 1, 9); rect(g, spec.seams, HEAD_X + 18, hy + 14, 1, 9); }
}

function drawMask(g, spec, expr) {
  // Masked face: shadow, only the mouth visible.
  const mx = HEAD_X + (HEAD_W - 6) / 2, my = HEAD_Y + 18 + (expr === 'surprise' ? 2 : 0);
  rect(g, PALETTE.ink, mx - 1, my - 1, 8, 4);
  rect(g, shade(spec.skin, 'white'), mx, my, 6, expr === 'angry' ? 1 : 2);
}

// Enemy headgear/beast shapes, read at the 16 px turn-bar size. Every enemy shows
// eyes (or a glowing visor) and a shape you can name: wolf with ears and a muzzle,
// toad with bulging eyes and a wide mouth, troll with a brow and tusks, wraith with
// two glowing eyes in a dark hood, crossbowman with a face under the hood.
function drawGear(g, spec) {
  const hy = HEAD_Y;
  if (spec.kettle) { // broad-brimmed kettle helm, face open below the brim
    rect(g, PALETTE.ink, HEAD_X - 6, hy - 2, HEAD_W + 12, 4);
    rect(g, spec.hair, HEAD_X - 5, hy - 1, HEAD_W + 10, 2);
  } else if (spec.crown) { // spiked crown
    rect(g, PALETTE.ink, HEAD_X - 4, hy - 7, HEAD_W + 8, 9);
    rect(g, spec.hair, HEAD_X - 3, hy - 6, HEAD_W + 6, 7);
    for (let i = 0; i < 3; i++) { rect(g, PALETTE.ink, HEAD_X + 2 + i * 8, hy - 12, 4, 6); rect(g, spec.seams, HEAD_X + 3 + i * 8, hy - 11, 2, 5); }
  } else if (spec.helm) { // open-face helm: band across the forehead, face shows
    rect(g, PALETTE.ink, HEAD_X - 3, hy - 2, HEAD_W + 6, 7);
    rect(g, spec.hair, HEAD_X - 2, hy - 1, HEAD_W + 4, 5);
  } else if (spec.hood) {
    rect(g, PALETTE.ink, HEAD_X - 4, hy - 3, HEAD_W + 8, 22);
    rect(g, spec.hair, HEAD_X - 3, hy - 2, HEAD_W + 6, 20);
    // Shadowed opening: eyes glow inside it.
    rect(g, shade(spec.hair, 'ink'), HEAD_X + 3, hy + 7, HEAD_W - 6, 10);
    // Hooded enemies keep a face; the brow band above is the only thing the hood
    // takes away.
    if (spec.eyes) {
      const y = HEAD_Y + 10;
      for (const x of [HEAD_X + 6, HEAD_X + HEAD_W - 10]) {
        rect(g, spec.eye, x - 1, y - 1, 6, 6); // glow halo
        rect(g, PALETTE.ink, x, y, 4, 4);
        rect(g, PALETTE.white, x + 1, y + 1, 2, 2);
      }
    } else if (!spec.visor) {
      const light = shade(spec.skin, 'white');
      const y = HEAD_Y + 10;
      rect(g, PALETTE.ink, HEAD_X + 4, y, HEAD_W - 8, 5);
      rect(g, light, HEAD_X + 5, y + 1, 4, 3);
      rect(g, light, HEAD_X + HEAD_W - 9, y + 1, 4, 3);
      rect(g, PALETTE.ink, HEAD_X + 6, y + 2, 2, 2);
      rect(g, PALETTE.ink, HEAD_X + HEAD_W - 8, y + 2, 2, 2);
    }
  }
  if (spec.veil) { rect(g, PALETTE.ink, HEAD_X - 5, hy + 14, HEAD_W + 10, 12); rect(g, shade(spec.outfit, 'ink'), HEAD_X - 4, hy + 15, HEAD_W + 8, 10); }
  if (spec.halo) { rect(g, PALETTE.ink, HEAD_X + 2, hy - 10, HEAD_W - 4, 6); rect(g, spec.eye, HEAD_X + 3, hy - 9, HEAD_W - 6, 4); }
  if (spec.beast) { // animal head: ears up, eyes and muzzle in the visible crop
    rect(g, PALETTE.ink, HEAD_X + 2, hy - 5, 6, 8); rect(g, spec.skin, HEAD_X + 3, hy - 4, 4, 6);
    rect(g, PALETTE.ink, HEAD_X + HEAD_W - 8, hy - 5, 6, 8); rect(g, spec.skin, HEAD_X + HEAD_W - 7, hy - 4, 4, 6);
    const ey = hy + 5; // eye row, inside the chip crop (source y 6..34)
    for (const x of [HEAD_X + 4, HEAD_X + HEAD_W - 9]) {
      rect(g, PALETTE.ink, x, ey, 5, 5);
      rect(g, spec.eye, x + 1, ey + 1, 3, 3);
      rect(g, PALETTE.ink, x + 2, ey + 2, 1, 1);
    }
    const my = hy + 15; // muzzle below the eyes
    rect(g, PALETTE.ink, HEAD_X + 5, my, HEAD_W - 10, 8);
    rect(g, shade(spec.skin, 'ink'), HEAD_X + 6, my + 1, HEAD_W - 12, 6);
    rect(g, PALETTE.ink, HEAD_X + HEAD_W / 2 - 2, my + 2, 4, 3); // nose
  }
  if (spec.toad) { // bulging eyes and a wide mouth, both inside the chip crop
    for (const x of [HEAD_X + 2, HEAD_X + HEAD_W - 10]) {
      rect(g, PALETTE.ink, x, hy + 3, 8, 8);
      rect(g, spec.eye, x + 1, hy + 4, 6, 6);
      rect(g, PALETTE.ink, x + 3, hy + 6, 2, 3);
    }
    rect(g, PALETTE.ink, HEAD_X + 4, hy + 17, HEAD_W - 8, 6); // wide mouth
    rect(g, shade(spec.skin, 'white'), HEAD_X + 5, hy + 18, HEAD_W - 10, 4);
  }
  if (spec.tusks) { // heavy brow over the eyes, tusks at the jaw line
    rect(g, PALETTE.ink, HEAD_X + 3, hy + 3, HEAD_W - 6, 3);
    rect(g, shade(spec.skin, 'ink'), HEAD_X + 4, hy + 4, HEAD_W - 8, 2);
    rect(g, PALETTE.paper, HEAD_X + 6, hy + 21, 2, 5);
    rect(g, PALETTE.paper, HEAD_X + HEAD_W - 8, hy + 21, 2, 5);
  }
  if (spec.visor) { rect(g, PALETTE.ink, HEAD_X + 2, hy + 10, HEAD_W - 4, 6); rect(g, spec.visor, HEAD_X + 3, hy + 11, HEAD_W - 6, 4); }
  if (spec.eyes) { // wraith: two glowing eyes inside the dark hood opening
    const y = HEAD_Y + 10;
    for (const x of [HEAD_X + 6, HEAD_X + HEAD_W - 10]) {
      rect(g, PALETTE.ink, x, y, 4, 4);
      rect(g, spec.eye, x + 1, y + 1, 2, 2);
    }
  }
}

function draw(spec, expr) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawBackHair(g, spec);
  drawFace(g, spec);
  drawNeck(g, spec);
  drawOutfit(g, spec);
  if (spec.beast) drawGear(g, spec);
  else if (spec.mask) { drawHair(g, spec); drawMask(g, spec, expr); }
  else { drawEyes(g, spec, expr); drawBrows(g, spec, expr); drawMouth(g, spec, expr); drawHair(g, spec); }
  drawGear(g, spec);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const cache = new Map();

export function portrait(charId, expression = 'neutral') {
  const key = `${charId}|${expression}`;
  if (!cache.has(key)) cache.set(key, draw(specOf(charId) || CAST.seryn, expression));
  return cache.get(key);
}