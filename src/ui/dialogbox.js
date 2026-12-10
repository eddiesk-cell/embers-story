// m-ui-dialogbox — story dialogue box: typewriter, portraits, choices (ART §5/§9/§10, ARCHITECTURE.md:138).
import { frame } from './frames.js';
import { portrait } from '../art/portraits.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';

// shortcut: no settings module in the import set, so the speed table is inlined (options.js:30/15/10).
const SPEED_MS = [30, 15, 10];
// ART §9 name-plate chip uses the speaker's job colour; cast has no job data, so each
// speaker is mapped to the colour their outfit uses (ART §5 portraits).
const PLATE = {
  Seryn: '#4A4A4F', Tomas: '#A03A2E', Kestrel: '#3F5D3A', Mother: '#5C4326',
  Heslop: '#5C4326', Vess: '#232323', Wren: '#3A5A8C', Draven: '#3A3F45',
  Ilyra: '#2B2B30', Garren: '#4A3524', Courier: '#3F5D3A', Soldier: '#3A3F45',
};
const castOf = (name) => {
  const m = String(name || '').toLowerCase().match(/[a-z]+/);
  return m && PLATE[m[0][0].toUpperCase() + m[0].slice(1)] ? m[0] : null;
};

const S = 2;               // design px -> canvas px, exactly as tutorial.js (S = 2)
const W = 320, H = 96;     // box size in design px, drawn at S
const PAGE = 3;            // at most 3 text lines per page; overflow goes to the next page
const LINE_H = 12;         // text line pitch in design px
const TEXT_TOP = 48;       // first text line y in design px

// Wraps text to the column width, measured with font.js (ART §10: 6 px per glyph + 1 px gap).
function wrap(text, maxPx) {
  const out = [];
  let cur = '';
  for (const word of String(text).split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (measure(next).w * S > maxPx && cur) { out.push(cur); cur = word; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

export function playDialogue(scene, layer, onEnd) {
  let canvas = null;
  let lines = [], idx = 0;
  let shown = 0, timer = 0, choices = null, cursor = 0;
  let resolveChoice = null;
  let ended = false;

  function ensure() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.bottom = '16px';
    canvas.style.left = '50%';
    canvas.style.transform = 'translateX(-50%)';
    canvas.style.imageRendering = 'pixelated';
    layer.appendChild(canvas);
    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('click', onClick);
  }

  function draw() {
    const line = lines[idx];
    if (!line) return;
    const text = String(line.text);
    const id = castOf(line.speaker);
    const name = id ? String(line.speaker) : '';
    canvas.width = W * S;
    canvas.height = H * S;
    canvas.style.width = `${W * S}px`;
    canvas.style.height = `${H * S}px`;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;

    // Name tab: a small frame above the box's top-left, never overlapping the border.
    if (name) {
      const nw = measure(name).w + 8;
      const nh = 12;
      const tx = 8;
      const ty = -(nh + 4);
      frame(g, tx, ty, nw, nh, '', 'panel');
      drawText(g, name, tx + 4, ty + 2, { colour: PALETTE.gold, scale: 1 });
    }

    frame(g, 0, 0, W, H, '', 'dialogue');
    // ART §9: 2 px gold inner line.
    g.strokeStyle = PALETTE.gold;
    g.lineWidth = 2;
    g.strokeRect(8, 8, W * S - 16, H * S - 16);

    // ART §5 portrait, left, 4x (64x64 texture -> 128x128 design px).
    const tx = id ? 160 : 16;
    if (id) {
      const p = portrait(id, line.expression || 'neutral');
      g.imageSmoothingEnabled = false;
      g.drawImage(p.image, 16, 32, 128, 128);
      // ART §5: 2 px ink border + 1 px gold inner line.
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 4;
      g.strokeRect(14, 30, 132, 132);
      g.strokeStyle = PALETTE.gold;
      g.lineWidth = 2;
      g.strokeRect(10, 26, 140, 140);
    }

    // Text column: from tx to the right border, measured at design scale.
    const maxPx = W - 8 - tx;
    const wrapped = wrap(text, maxPx);
    const page = wrapped.slice(0, PAGE);
    // Typewriter: only the characters on this page are shown.
    const pageChars = page.reduce((n, l) => n + l.length + (l === page[page.length - 1] ? 0 : 1), 0);
    const shownPage = Math.min(shown, pageChars);
    let used = 0;
    page.forEach((l, i) => {
      const take = Math.max(0, Math.min(l.length, shownPage - used));
      used += l.length + 1;
      if (take <= 0) return;
      const partial = l.slice(0, take);
      drawText(g, partial, tx, TEXT_TOP + i * LINE_H, { colour: PALETTE.paper, scale: 1 });
      if (shown < text.length && i === page.length - 1) {
        // Gold blink cursor after the last drawn character (ART §9).
        g.fillStyle = PALETTE.gold;
        g.fillRect(tx + measure(partial).w * S, TEXT_TOP + i * LINE_H * S + 2, 4, 10);
      }
    });

    // Choices: below the box, up to 4 lines, cursor on the selected one.
    if (choices && shown >= text.length) {
      choices.slice(0, 4).forEach((c, i) => {
        const y = H + 8 + i * 18;
        const sel = i === cursor;
        const label = typeof c === 'string' ? c : (c.text || '');
        if (sel) {
          g.fillStyle = PALETTE.paper;
          g.beginPath();
          g.moveTo((tx - 12) * S, y * S + 2);
          g.lineTo((tx - 4) * S, y * S + 8);
          g.lineTo((tx - 12) * S, y * S + 14);
          g.closePath();
          g.fill();
        }
        drawText(g, label, tx, y, { colour: sel ? PALETTE['gold-light'] : PALETTE.paper, scale: 1 });
      });
    }
  }

  function tick() {
    const line = lines[idx];
    if (!line || shown >= String(line.text).length) return;
    shown += 1;
    draw();
  }

  function start() {
    clearInterval(timer);
    timer = setInterval(tick, SPEED_MS[1] ?? 30);
  }

  function next() {
    clearInterval(timer);
    idx += 1;
    shown = 0;
    choices = null;
    cursor = 0;
    if (idx >= lines.length) {
      ended = true;
      canvas.style.display = 'none';
      onEnd?.();
      return;
    }
    choices = lines[idx].choices || null;
    draw();
    if (!choices) start();
  }

  function advance() {
    const line = lines[idx];
    if (!line || ended) return;
    const text = String(line.text);
    if (shown < text.length) {
      // Skip the typewriter: show the whole line at once.
      clearInterval(timer);
      shown = text.length;
      draw();
      return;
    }
    if (choices) {
      const pick = choices[cursor];
      const fn = resolveChoice;
      resolveChoice = null;
      fn?.(pick);
    }
    next();
  }

  function onKeyDown(e) {
    if (!canvas || ended) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      advance();
    } else if (choices && shown >= String(lines[idx].text).length) {
      if (e.key === 'ArrowUp' || e.key === 'w') { cursor = (cursor + choices.length - 1) % choices.length; draw(); }
      else if (e.key === 'ArrowDown' || e.key === 's') { cursor = (cursor + 1) % choices.length; draw(); }
    }
  }

  function onClick() { if (!ended) advance(); }

  // play(linesOrLine) — lines: [{speaker, expression, text, choices?}].
  // Returns a Promise resolving to the chosen choice (undefined when none).
  function play(linesOrLine) {
    lines = Array.isArray(linesOrLine) ? linesOrLine.slice() : [linesOrLine];
    idx = 0;
    shown = 0;
    choices = null;
    cursor = 0;
    ended = false;
    ensure();
    canvas.style.display = 'block';
    draw();
    start();
    return new Promise((res) => { resolveChoice = res; });
  }

  function dispose() {
    clearInterval(timer);
    window.removeEventListener('keydown', onKeyDown);
    if (canvas) canvas.removeEventListener('click', onClick);
    if (canvas) canvas.remove();
    canvas = null; lines = []; idx = 0; shown = 0; timer = 0; choices = null; resolveChoice = null; ended = true;
  }

  return { play, dispose };
}

export default playDialogue;