// m-ui-tutorial — Tutorial overlay: instruction box, step tracking (GDD §11).
// createTutorial(layer) -> {run(steps), check(stepId), highlight(rects), current(), dispose()}.
// Steps are order-free: any step completes on its own action, on any LATER step's
// action, or after two hero turns pass. The box sits top-right under the turn
// strip and H hides/shows it. current() is the shown step id, or null when finished.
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
  let hidden = false;
  let heroTurns = 0;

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
    const onKey = (e) => {
      if (e.key === 'h' || e.key === 'H') { hidden = !hidden; applyVisible(); }
    };
    window.addEventListener('keydown', onKey);
    box._off = () => window.removeEventListener('keydown', onKey);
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
    drawText(g, 'H: hide/show', 8 * S, (H - 14) * S, { colour: PALETTE.slate, scale: 1 });
    box.appendChild(c);
    // Top-right corner, under the turn strip.
    box.style.left = `${window.innerWidth - W * S - 12}px`;
    box.style.top = `${12 + 40}px`;
  }

  function applyVisible() {
    const vis = !hidden && index >= 0 && index < steps.length;
    if (dim) dim.style.display = vis ? '' : 'none';
    if (box) box.style.display = vis ? '' : 'none';
  }

  function show() {
    ensure();
    drawBox(steps[index]);
    applyVisible();
  }

  function finish() {
    index = steps.length;
    applyVisible();
  }

  function run(stepsArg) {
    steps = Array.isArray(stepsArg) ? stepsArg.slice() : TUTORIAL.slice();
    index = 0;
    heroTurns = 0;
    hidden = false;
    show();
  }

  // check(stepId): steps are order-free. Marks this step done; every step at or
  // before it is also done (a later action satisfies the earlier ones). Returns
  // the next step or null when all steps are done.
  function check(stepId) {
    const i = steps.findIndex((s) => s.id === stepId);
    if (i < 0) return null;
    if (i <= index) return index < steps.length ? steps[index] : null; // already done or passed
    for (let k = index; k < i; k++) steps[k].autoDone = true;
    index = i;
    heroTurns = 0;
    if (index >= steps.length) { finish(); return null; }
    show();
    return steps[index];
  }

  // noteHeroTurn(): counts hero turns; after two turns the current step is done
  // without its action. The box never blocks the next step.
  function noteHeroTurn() {
    if (index < 0 || index >= steps.length) return;
    heroTurns += 1;
    if (heroTurns >= 2) check(steps[index].id === 'T9' ? 'T9' : steps[index + 1].id);
  }

  // current(): id of the step now shown, or null when finished.
  function current() {
    if (index < 0 || index >= steps.length) return null;
    return steps[index].id;
  }

  function dispose() {
    if (dim) dim.remove();
    if (box) { if (box._off) box._off(); box.remove(); }
    dim = null; box = null; steps = []; index = -1; heroTurns = 0; hidden = false;
  }

  return { run, check, highlight, current, noteHeroTurn, dispose };
}