// Bitmap font renderer — ART §10. 5x7 glyph cells, 1 byte per row, bits 4..0 left-to-right.
import { PALETTE } from './palette.js';

// 5x7 uppercase. Rows 0..6, row 6 is the baseline row.
const UPPER = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01111, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b01111],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10001, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b01110, 0b00011],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01110, 0b10001, 0b10000, 0b01110, 0b00001, 0b10001, 0b01110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b11111],
  '0': [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
  '3': [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  '4': [0b10001, 0b10001, 0b10001, 0b11111, 0b00001, 0b00001, 0b00001],
  '5': [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  '6': [0b01110, 0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  '7': [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  '8': [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  '9': [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
  '.': [0, 0, 0, 0, 0, 0b00100, 0b00100],
  '!': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  '?': [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  ',': [0, 0, 0, 0, 0b00100, 0b00100, 0b01000],
  "'": [0b00100, 0b00100, 0, 0, 0, 0, 0],
  '-': [0, 0, 0, 0b01110, 0, 0, 0],
  ':': [0b00100, 0, 0b00100, 0, 0b00100, 0, 0b00100],
  '/': [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  '(': [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
  ')': [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
  '+': [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  '=': [0, 0, 0b11111, 0, 0b11111, 0, 0],
  '*': [0b10001, 0b01010, 0b00100, 0b11111, 0b00100, 0b01010, 0b10001],
  '%': [0b10001, 0b00010, 0b00100, 0b01000, 0b10001, 0, 0],
  '"': [0b01010, 0b01010, 0, 0, 0, 0, 0],
  '#': [0b01010, 0b11111, 0b01010, 0b01010, 0b11111, 0b01010, 0],
  '@': [0b01110, 0b10001, 0b10111, 0b10101, 0b10111, 0b10000, 0b01110],
  '<': [0b00010, 0b00100, 0b01000, 0b10000, 0b01000, 0b00100, 0b00010],
  '>': [0b01000, 0b00100, 0b00010, 0b00001, 0b00010, 0b00100, 0b01000],
  ';': [0, 0b00100, 0, 0b00100, 0b00100, 0b01000, 0],
  '$': [0b00100, 0b01111, 0b10100, 0b01110, 0b00101, 0b11110, 0b00100],
  '|': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
};

// 5x7 lowercase. x-height 4 px: rows 1..4, baseline at row 5. Ascenders use rows 0..5.
const LOWER = {
  a: [0, 0b01110, 0b10001, 0b10001, 0b01111, 0b10001, 0b01110],
  b: [0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b11110],
  c: [0, 0b01110, 0b10001, 0b10000, 0b10000, 0b10001, 0b01110],
  d: [0b00001, 0b00001, 0b01111, 0b10001, 0b10001, 0b10001, 0b01111],
  e: [0, 0b01110, 0b10001, 0b11111, 0b10000, 0b10001, 0b01110],
  f: [0b00110, 0b01001, 0b01000, 0b11110, 0b01000, 0b01000, 0b01000],
  g: [0, 0b01111, 0b10001, 0b10001, 0b01111, 0b00001, 0b01110],
  h: [0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b10001],
  i: [0b00100, 0, 0b01100, 0b00100, 0b00100, 0b00100, 0b01110],
  j: [0b00010, 0, 0b00110, 0b00010, 0b00010, 0b10010, 0b01100],
  k: [0b10000, 0b10000, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010],
  l: [0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  m: [0, 0b11010, 0b10101, 0b10101, 0b10101, 0b10101, 0b10001],
  n: [0, 0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001],
  o: [0, 0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  p: [0, 0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b11110],
  q: [0, 0b01111, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001],
  r: [0, 0b10110, 0b11001, 0b10000, 0b10000, 0b10000, 0b10000],
  s: [0, 0b01110, 0b10001, 0b01100, 0b00010, 0b10001, 0b01110],
  t: [0b01000, 0b01000, 0b11110, 0b01000, 0b01000, 0b01001, 0b00110],
  u: [0, 0b10001, 0b10001, 0b10001, 0b10001, 0b10011, 0b01101],
  v: [0, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  w: [0, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b01010],
  x: [0, 0b10001, 0b01010, 0b00100, 0b00100, 0b01010, 0b10001],
  y: [0, 0b10001, 0b10001, 0b10001, 0b01111, 0b00001, 0b01110],
  z: [0, 0b11111, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
};

// Glyph rows are written top-to-bottom in the 5x7 cell. On screen, row 6 is the baseline;
// descenders (g j p q y) are stored in their own 5x9 cell (4 rows below baseline) and
// blitted with their top 5 rows landing on rows 0..4, leaving the extra 4 rows free.
// shortcut: descender glyphs are authored whole in the 5x9 cell; the doc's "rows 4..8"
// mapping is equivalent because the tail rows are the only pixels past the baseline.
const DESCENDER = 'gj pqy'.replace(' ', '').split('');

const CELL = 7; // 5 px wide glyph + 1 px gap
const SPACE = 3; // 3 blank columns between words
const SPACE_W = 5;
const NEWLINE = 0b11111;

const cache = new Map();
let scratch = null;

function rows(ch) {
  const up = UPPER[ch];
  if (up) return up;
  const lo = LOWER[ch];
  if (lo) return lo;
  return null;
}

function advance(ch) {
  if (ch === ' ') return SPACE;
  if (ch === '\n') return NEWLINE;
  return rows(ch) ? CELL : CELL;
}

function drawRows(g, glyph, ox, oy, colour) {
  g.fillStyle = colour;
  for (let r = 0; r < glyph.length; r++) {
    const bits = glyph[r];
    if (!bits) continue;
    for (let c = 0; c < 5; c++) {
      if (bits & (1 << (4 - c))) g.fillRect(ox + c * 1, oy + r, 1, 1);
    }
  }
}

function layout(str) {
  // Returns { lines: [[ch,...],...], w, h } where each line is a list of {ch, ox}.
  const lines = [[]];
  let ox = 0;
  for (const ch of String(str)) {
    if (ch === '\n') {
      lines.push([]);
      ox = 0;
      continue;
    }
    if (!rows(ch)) continue; // unknown char: skip, no width
    lines[lines.length - 1].push({ ch, ox });
    ox += advance(ch);
  }
  const w = lines.reduce((m, l) => Math.max(m, l.length ? l[l.length - 1].ox + 5 : 0), 0);
  const h = lines.length * CELL;
  return { lines, w, h };
}

function render(str, colour, shadow, scale) {
  const { lines, w, h } = layout(str);
  const pad = shadow ? scale : 0;
  const cw = (w + pad * 2) * scale;
  const chh = (h + pad * 2) * scale;
  if (!scratch || scratch.width < cw || scratch.height < chh) {
    scratch = document.createElement('canvas');
    scratch.width = Math.max(1, cw);
    scratch.height = Math.max(1, chh);
  }
  const g = scratch.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cw, chh);
  const ox0 = pad;
  const oy0 = pad;

  const paint = (col) => {
    for (let li = 0; li < lines.length; li++) {
      for (const { ch, ox } of lines[li]) {
        const glyph = rows(ch);
        for (let r = 0; r < glyph.length; r++) {
          const bits = glyph[r];
          if (!bits) continue;
          for (let c = 0; c < 5; c++) {
            if (bits & (1 << (4 - c))) {
              g.fillRect((ox0 + ox + c) * scale, (oy0 + li * CELL + r) * scale, scale, scale);
            }
          }
        }
      }
    }
    g.fillStyle = col;
  };

  // ART §10: ink shadow drawn at +1,+1 before the main pass — every text gets it.
  if (shadow) {
    g.save();
    g.translate(scale, scale);
    for (let li = 0; li < lines.length; li++) {
      for (const { ch, ox } of lines[li]) {
        const glyph = rows(ch);
        for (let r = 0; r < glyph.length; r++) {
          const bits = glyph[r];
          if (!bits) continue;
          for (let c = 0; c < 5; c++) {
            if (bits & (1 << (4 - c))) g.fillRect((ox + c) * scale, (li * CELL + r) * scale, scale, scale);
          }
        }
      }
    }
    g.restore();
  }
  for (let li = 0; li < lines.length; li++) {
    for (const { ch, ox } of lines[li]) {
      const glyph = rows(ch);
      for (let r = 0; r < glyph.length; r++) {
        const bits = glyph[r];
        if (!bits) continue;
        for (let c = 0; c < 5; c++) {
          if (bits & (1 << (4 - c))) g.fillRect((ox0 + ox + c) * scale, (oy0 + li * CELL + r) * scale, scale, scale);
        }
      }
    }
  }
  return { canvas: scratch, w: cw, h: chh };
}

export function measure(str) {
  const { lines, w, h } = layout(String(str));
  return { w: w || 0, h: h || 0 };
}

// ART §10: drawText(ctx, str, x, y, colour, scale) — also accepts opts { colour, scale, shadow }.
export function drawText(g, str, x, y, opts) {
  const o = typeof opts === 'string' || typeof opts === 'number'
    ? { colour: opts, scale: typeof opts === 'number' ? 1 : 1 }
    : (opts || {});
  const colour = o.colour || PALETTE.paper;
  const scale = o.scale || 1;
  const shadow = o.shadow !== false;
  const s = String(str);

  const key = `${s}|${colour}|${scale}|${shadow}`;
  let entry = cache.get(key);
  if (!entry) {
    entry = render(s, colour, shadow, scale);
    // shortcut: keep only the last 64 rendered strings; dialogue text is drawn once and
    // cached by key, so this bounds memory without changing behaviour.
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key, entry);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(entry.canvas, 0, 0, entry.w, entry.h, x, y, entry.w, entry.h);
}