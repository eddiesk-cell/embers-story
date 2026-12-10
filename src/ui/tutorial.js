// m-ui-tutorial — Tutorial overlay: dim-out, instruction box, step tracking (GDD §11).
// createTutorial(layer) -> {run(steps), check(stepId)}.
// GDD §11: the UI dims everything outside the highlighted tile(s); the instruction
// box is not dismissable; steps run in order, a step cannot be skipped.
import { frame } from './frames.js';
import { drawText } from '../art/font.js';
import { TUTORIAL } from '../data/story/tutorial.js';
import { PALETTE } from '../art/palette.js';

const S = 2;

export function createTutorial(layer) {
  let steps = [];
  let index = -1;
  let dim = null;
  let box = null;

  function ensure() {
    if (dim) return;
    const c = document.createElement('canvas');
    c.style.position = 'absolute';
    c.style.pointerEvents = 'none';
    layer.appendChild(c);
    dim = c;
    box = document.createElement('div');
    box.style.position = 'absolute';
    box.style.pointerEvents = 'none';
    layer.appendChild(box);
  }

  function drawDim() {
    if (!dim) return;
    dim.width = window.innerWidth;
    dim.height = window.innerHeight;
    const g = dim.getContext('2d');
    g.clearRect(0, 0, dim.width, dim.height);
  }

  // GDD §11: dims everything OUTSIDE the highlighted tile(s). rects is a list of
  // screen-pixel {x, y, w, h} the battle scene passes in; each redraw fills the
  // dim, clears every rect, then outlines each with 2 px gold.
  function highlight(rects) {
    if (!dim || !rects || !rects.length) return;
    dim.width = window.innerWidth;
    dim.height = window.innerHeight;
    const g = dim.getContext('2d');
    g.fillStyle = 'rgba(22, 16, 28, 0.7)'; // PALETTE.black at 70%
    g.fillRect(0, 0, dim.width, dim.height);
    for (const r of rects) {
      g.clearRect(r.x, r.y, r.w, r.h);
      g.strokeStyle = PALETTE.gold;
      g.lineWidth = 2;
      g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
  }

  function drawBox(step) {
    if (!box || !step) return;
    const W = 200, H = 56;
    box.innerHTML = '';
    const c = document.createElement('canvas');
    c.width = W * S; c.height = H * S;
    c.style.width = `${W * S}px`;
    c.style.height = `${H * S}px`;
    c.style.imageRendering = 'pixelated';
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    frame(g, 0, 0, W, H, `STEP ${step.id}`, 'panel');
    // Instruction text, wrapped into the box below the title.
    const words = String(step.instruction || '').split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (next.length > 30) { lines.push(cur); cur = w; }
      else cur = next;
    }
    if (cur) lines.push(cur);
    lines.slice(0, 2).forEach((line, i) => {
      drawText(g, line, 8 * S, (18 + i * 11) * S, { colour: PALETTE.paper, scale: 1 });
    });
    // Step tracking: a row of dots, one per step, filled up to the current one.
    const dotsY = (H - 8) * S;
    steps.forEach((s, i) => {
      g.fillStyle = i <= index ? PALETTE.gold : PALETTE.slate;
      g.fillRect((8 + i * 8) * S, dotsY, 4 * S, 4 * S);
    });
    box.appendChild(c);
    box.style.left = `${Math.round((window.innerWidth - W * S) / 2)}px`;
    box.style.top = `${Math.round(window.innerHeight * 0.72)}px`;
  }

  function show() {
    ensure();
    drawDim();
    drawBox(steps[index]);
  }

  function run(stepsArg) {
    steps = Array.isArray(stepsArg) ? stepsArg.slice() : TUTORIAL.slice();
    index = 0;
    show();
  }

  // check(stepId): marks the step complete and advances. Returns the next step or
  // null when all steps are done. GDD §11: a step cannot be skipped.
  function check(stepId) {
    const cur = steps[index];
    if (!cur || cur.id !== stepId) return null; // wrong id: does not advance
    index += 1;
    if (index >= steps.length) {
      if (dim) dim.style.display = 'none';
      if (box) box.style.display = 'none';
      return null;
    }
    show();
    return steps[index];
  }

  function dispose() {
    if (dim) dim.remove();
    if (box) box.remove();
    dim = null; box = null; steps = []; index = -1;
  }

  return { run, check, highlight, dispose };
}