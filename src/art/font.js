// Bitmap font renderer — ART §10.
// Every glyph is a bit pattern, 1 byte per row, bits 4..0 = pixels left→right.
// Cells: uppercase/digits/punctuation 5x7 (baseline row 6), lowercase 5x7 (x-height 4,
// baseline row 5), descender letters g j p q y in their own 5x9 cell (rows 0..4 = the
// 5x7 band, rows 5..8 = 4 rows below baseline, of which 1 px is the tail).
// 1 px strokes only, no anti-aliasing, 6 px letter cell (1 px gap), no serifs.
import { PALETTE } from './palette.js';

const CELL = 7; // glyph cell height; letters sit on a 6 px cell with a 1 px gap
const SPACE_W = 5; // blank columns between words
const SPACE_C = 3; // 1 px gap either side of the gap
const NEWLINE = -1;

// 5x7 uppercase. Row 6 is the baseline row.
const UPPER = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01111, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b01111],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  // ART §10: the I/l glyph is a 1 px vertical bar centred.
  I: [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10001, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  // ART §10: O is a rounded 5x7 ring.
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
  // ART §10 punctuation.
  '.': [0, 0, 0, 0, 0, 0, 0b00100],
  '!': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  '?': [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  ',': [0, 0, 0, 0, 0b00100, 0b00100, 0b01000],
  "'": [0b00100, 0b00100, 0, 0, 0, 0, 0],
  '-': [0, 0, 0, 0b01110, 0, 0, 0],
  ':': [0b00100, 0b00100, 0, 0b00100, 0b00100, 0, 0b00100],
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

// 5x7 lowercase: real 5x7 set, x-height 4 px (rows 1..4), baseline at row 5.
// Rounded bowls and stems, no full-height squash.
const LOWER = {
  a: [0, 0b01110, 0b10001, 0b10001, 0b01111, 0b10001, 0b01110],
  b: [0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b11110],
  c: [0, 0b01110, 0b10001, 0b10000, 0b10000, 0b10001, 0b01110],
  d: [0b00001, 0b00001, 0b01111, 0b10001, 0b10001, 0b10001, 0b01111],
  e: [0, 0b01110, 0b10001, 0b11111, 0b10000, 0b10001, 0b01110],
  f: [0b00110, 0b01001, 0b01000, 0b11110, 0b01000, 0b01000, 0b01000],
  h: [0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b10001, 0b10001],
  i: [0b00100, 0, 0b01100, 0b00100, 0b00100, 0b00100, 0b01110],
  k: [0b10000, 0b10000, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010],
  l: [0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  m: [0, 0b11010, 0b10101, 0b10101, 0b10101, 0b10101, 0b10001],
  n: [0, 0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001],
  o: [0, 0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  r: [0, 0b10110, 0b11001, 0b10000, 0b10000, 0b10000, 0b10000],
  s: [0, 0b01110, 0b10001, 0b01100, 0b00010, 0b10001, 0b01110],
  t: [0b01000, 0b01000, 0b11110, 0b01000, 0b01000, 0b01001, 0b00110],
  u: [0, 0b10001, 0b10001, 0b10001, 0b10001, 0b10011, 0b01101],
  v: [0, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  w: [0, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b01010],
  x: [0, 0b10001, 0b01010, 0b00100, 0b00100, 0b01010, 0b10001],
  z: [0, 0b11111, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
};

// 5x9 descender cell: rows 0..4 are the 5x7 band (baseline row 5), rows 5..8 the four
// rows below it. ART §10: the tail is 1 px, extending 2 rows below baseline.
const DESCENDER = {
  g: [0, 0b01111, 0b10001, 0b10001, 0b01111, 0b00001, 0b01110, 0, 0],
  j: [0b00010, 0, 0b00110, 0b00010, 0b00010, 0b10010, 0b01100, 0, 0],
  p: [0, 0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b11110, 0, 0],
  q: [0, 0b01111, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0, 0],
  y: [0, 0b10001, 0b10001, 0b10001, 0b01111, 0b00001, 0b01110, 0, 0],
};

const SETS = [UPPER, LOWER, DESCENDER];

function glyph(ch) {
  for (let i = 0; i < SETS.length; i++) {
    const r = SETS[i][ch];
    if (r) return { rows: r, band: i === 2 ? 5 : 0 };
  }
  return null;
}

// Lays the string into lines of { ch, ox }. Unknown characters take no width.
function layout(str) {
  const lines = [[]];
  let ox = 0;
  for (const ch of String(str)) {
    if (ch === '\n') {
      lines.push([]);
      ox = 0;
    } else if (ch === ' ') {
      ox += SPACE_W;
    } else if (glyph(ch)) {
      lines[lines.length - 1].push({ ch, ox });
      ox += CELL;
    }
  }
  let w = 0;
  for (const line of lines) {
    if (line.length) w = Math.max(w, line[line.length - 1].ox + 5);
  }
  return { lines, w, h: lines.length * CELL };
}

// Blits one glyph into ctx at (px, py) in unscaled cell units.
function blit(g, rowSet, ox, oy, scale) {
  g.fillStyle = g.__fontColour;
  for (let r = 0; r < rowSet.length; r++) {
    const bits = rowSet[r];
    if (!bits) continue;
    for (let c = 0; c < 5; c++) {
      if (bits & (1 << (4 - c))) g.fillRect((ox + c) * scale, (oy + r) * scale, scale, scale);
    }
  }
}

const cache = new Map();
let scratch = null;

function render(str, colour, shadow, scale) {
  const { lines, w, h } = layout(str);
  const pad = shadow ? scale : 0;
  const cw = Math.max(1, (w + pad * 2) * scale);
  const chh = Math.max(1, (h + pad * 2) * scale);
  if (!scratch || scratch.width < cw || scratch.height < chh) {
    scratch = document.createElement('canvas');
    scratch.width = cw;
    scratch.height = chh;
  }
  const g = scratch.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cw, chh);
  g.__fontColour = PALETTE.ink;
  // ART §10: ink drop-shadow at +1,+1 before the main pass — every text gets it.
  if (shadow) {
    for (const line of lines) {
      for (const { ch, ox } of line) {
        const gl = glyph(ch);
        blit(g, gl.rows, 1 + ox, gl.band + 1, scale);
      }
    }
  }
  g.__fontColour = colour;
  for (let li = 0; li < lines.length; li++) {
    for (const { ch, ox } of lines[li]) {
      const gl = glyph(ch);
      blit(g, gl.rows, pad + ox, pad + li * CELL + gl.band, scale);
    }
  }
  return { canvas: scratch, w: cw, h: chh };
}

// ART §10: measure(str) -> { w, h } in unscaled pixels.
export function measure(str) {
  const { w, h } = layout(String(str));
  return { w, h };
}

// ART §10: drawText(g, str, x, y, opts). opts = { colour, scale, shadow }.
// drawText(g, str, x, y, colour, scale) is accepted too.
export function drawText(g, str, x, y, opts) {
  const o = typeof opts === 'object' && opts !== null ? opts : { colour: opts, scale: arguments.length > 5 ? arguments[5] : 1 };
  const colour = o.colour || PALETTE.paper;
  const scale = o.scale || 1;
  const shadow = o.shadow !== false;
  const s = String(str);
  const key = `${s}\u0000${colour}\u0000${scale}\u0000${shadow}`;

  let entry = cache.get(key);
  if (!entry) {
    entry = render(s, colour, shadow, scale);
    // shortcut: render() reuses one scratch canvas, so cached entries alias it. Freeze a
    // copy per key and bound the cache; dialogue text is drawn once, so this never bites.
    const copy = document.createElement('canvas');
    copy.width = entry.canvas.width;
    copy.height = entry.canvas.height;
    copy.getContext('2d').drawImage(entry.canvas, 0, 0);
    entry = { canvas: copy, w: entry.w, h: entry.h };
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    cache.set(key, entry);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(entry.canvas, x, y);
}