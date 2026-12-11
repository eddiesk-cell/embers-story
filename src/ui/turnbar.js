// m-ui-turnbar — CT turn-order strip (GDD §1, tutorial T6, ART §9).
// createTurnBar(layer) -> {update(units), dispose()}. GDD §1: "The UI computes the
// next 12 turns by simulating rule 2, assuming every unit moves and acts" — the sim
// lives in src/battle/ct.js nextTurns(); this file only draws it.
// ART §9: top of screen; 24x24 chips (16x16 portrait thumbnail) on a 2 px ink bar,
// ordered left->right by speed; active chip has a 2 px gold border; 2 px paper
// progress line under the bar shows time to next turn.
// Tests use a stub layer with no document; DOM is built lazily on first non-empty
// update so the module loads in Node (GDD §1: strip is a guide, not state — update()
// never mutates unit CT, so the simulation is pure).
import { nextTurns } from '../battle/ct.js';

// UI px -> world px for the scene sandbox; battle.js will pass its own (or leave 2x).
const UI_SCALE = 2;

// shortcut: colours inlined so the module loads without a DOM (tests stub the layer).
// Ceiling: upgrade to PALETTE import when the browser scene owns the module.
const INK = '#241c2c';
const GOLD = '#f0d070';
const BLUE = '#4aa8ff';
const RED = '#ff4a3a';
const PAPER = '#efe6d8';

// shortcut: portrait guarded for Node tests (no DOM).
// Ceiling: upgrade when battle.js wires the real portrait module.
let portrait;
try { portrait = (await import('../art/portraits.js')).portrait; } catch { portrait = null; }

export function createTurnBar(layer) {
  let chips = [];
  let dom = null;

  function ensureDom() {
    if (dom) return;
    const strip = document.createElement('div');
    strip.style.position = 'absolute';
    strip.style.top = '0';
    strip.style.left = '0';
    layer.appendChild(strip);
    dom = { strip };
  }

  function clear() {
    chips = [];
    if (dom) dom.strip.innerHTML = '';
    else while (layer.children.length > 0) layer.removeChild(layer.children[0]);
  }

  // GDD §1: dead units excluded; strip shows next 12 simulated turns (guide, not
  // prediction). Chips are plain records with .unit so the stub layer's stripOrder()
  // can read them without a DOM.
  function update(units) {
    const living = (units || []).filter((u) => u && u.hp > 0);
    if (!living.length) {
      clear();
      return;
    }
    if (typeof document !== 'undefined') ensureDom();
    clear();
    const turns = nextTurns(living, 12).map((t) => t.unit);

    if (typeof document !== 'undefined') {
      const bar = document.createElement('div');
      bar.style.display = 'flex';
      bar.style.background = INK;
      bar.style.padding = `${2 * UI_SCALE}px`;
      bar.style.width = 'max-content';
      dom.strip.appendChild(bar);

      turns.forEach((u, i) => {
        const chip = document.createElement('div');
        chip.style.width = `${24 * UI_SCALE}px`;
        chip.style.height = `${24 * UI_SCALE}px`;
        chip.style.position = 'relative';
        chip.style.flex = '0 0 auto';
        chip.style.boxSizing = 'border-box';
        const isPlayer = u.team === 'player' || u.side === 'player';
        const borderColour = i === 0 ? GOLD : isPlayer ? BLUE : RED;
        chip.style.border = `${2 * UI_SCALE}px solid ${borderColour}`;
        const cv = document.createElement('canvas');
        cv.width = 16; cv.height = 16;
        const g = cv.getContext('2d');
        g.imageSmoothingEnabled = false;
        // ART §9: 16x16 thumbnail from the portrait canvas (face crop). Enemies
        // fall back to their own name-derived id, never to the hero's face.
        const id = u.id || u.name || (u.team === 'enemy' ? 'foe' : 'seryn');
        const pt = portrait ? portrait(id) : null;
        if (pt) g.drawImage(pt.image, 18, 6, 28, 28, 0, 0, 16, 16);
        cv.style.width = `${16 * UI_SCALE}px`;
        cv.style.height = `${16 * UI_SCALE}px`;
        cv.style.imageRendering = 'pixelated';
        cv.style.position = 'absolute';
        cv.style.left = '50%';
        cv.style.top = '50%';
        cv.style.transform = 'translate(-50%, -50%)';
        chip.appendChild(cv);
        bar.appendChild(chip);
      });

      // ART §9: 2 px paper progress line under the bar shows time to next turn.
      const progress = document.createElement('div');
      progress.style.height = `${2 * UI_SCALE}px`;
      progress.style.background = PAPER;
      const lead = turns[0];
      const toGo = Math.max(0, 100 - (lead.ct ?? 0));
      const width = Math.max(0, Math.min(1, toGo / 100));
      progress.style.width = `${Math.round(100 * width) * UI_SCALE}%`;
      dom.strip.appendChild(progress);
    } else {
      // No DOM (Node tests): add chips directly to layer so stripOrder() can read them.
      turns.forEach((u) => {
        const chip = { unit: u };
        layer.appendChild(chip);
        chips.push(chip);
      });
    }
  }

  function dispose() {
    clear();
    dom = null;
  }

  return { update, dispose, order: () => chips.map((c) => c.unit) };
}