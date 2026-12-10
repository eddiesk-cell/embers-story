// m-ui-menus-party — party order and stats menu (GDD §4).
// Imports: src/ui/frames.js, src/core/state.js (ARCHITECTURE §src/ui/).
import { frame } from '../frames.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';

// GDD §4: party menu shows name, job, level, and core stats (PA, MA, PAD, MAD, HP, MP, Spd).
// Base stats at level 1 from src/data/jobs.js; growths are per level (index 0..6 = PA/MA/PAD/MAD/HP/MP/Spd).
const BASE_STATS = {
  ashblade:      { PA: 66, MA: 22, PAD: 55, MAD: 30, HP: 62, MP: 12, Spd: 12 },
  longshot:      { PA: 66, MA: 20, PAD: 44, MAD: 28, HP: 52, MP: 12, Spd: 16 },
  hearthkeeper:  { PA: 34, MA: 58, PAD: 40, MAD: 52, HP: 46, MP: 40, Spd: 13 },
  emberwright:   { PA: 36, MA: 62, PAD: 38, MAD: 48, HP: 44, MP: 44, Spd: 14 },
  silkcut:       { PA: 66, MA: 24, PAD: 46, MAD: 32, HP: 50, MP: 16, Spd: 20 },
};
const GROWTHS = {
  ashblade:     [4, 1, 4, 2, 9, 2, 1],
  longshot:     [3, 1, 3, 2, 7, 2, 2],
  hearthkeeper: [1, 4, 2, 4, 6, 7, 1],
  emberwright:  [1, 4, 2, 3, 5, 8, 1],
  silkcut:      [4, 1, 3, 2, 7, 3, 3],
};
const STAT_KEYS = ['PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];

function computeStats(unit) {
  const job = unit.job;
  const g = unit.level - 1;
  const base = BASE_STATS[job];
  const growths = GROWTHS[job];
  const stats = {};
  STAT_KEYS.forEach((k, i) => { stats[k] = base[k] + growths[i] * g; });
  return stats;
}

// Render the party menu onto a canvas at 2x scale (ART §9).
// frame() takes logical UI px and draws at 2x internally.
// drawText() takes screen px directly (no internal scaling).
export function renderPartyMenu(THREE) {
  const state = getState();
  const party = state.party;
  const S = 2;

  // Logical dimensions (what frame() expects).
  const NAME_W = 40;   // logical px for name column
  const JOB_W  = 20;   // logical px for job abbreviation column
  const COL_W  = 16;   // logical px per stat column
  const ROW_H  = 12;
  const PAD    = 8;
  const TITLE_H = 16;  // space reserved for the frame title (scale 2 text)
  const HEADER_H = 10; // space for column labels
  const W = PAD * 2 + NAME_W + JOB_W + COL_W * STAT_KEYS.length;
  const H = TITLE_H + HEADER_H + PAD + ROW_H * party.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  // frame() draws at 2x internally — pass logical coords.
  frame(g, 0, 0, W, H, 'PARTY', 'panel');

  // Column headers below the title area.
  const headerY = (TITLE_H + HEADER_H - 2) * S;
  drawText(g, 'Name', PAD * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  drawText(g, 'Job', (PAD + NAME_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  STAT_KEYS.forEach((k, i) => {
    drawText(g, k, (PAD + NAME_W + JOB_W + i * COL_W) * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  });

  party.forEach((unit, idx) => {
    const stats = computeStats(unit);
    const rowY = (TITLE_H + HEADER_H + PAD + idx * ROW_H) * S;

    drawText(g, unit.name, PAD * S, rowY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });

    const jobAbbr = unit.job.slice(0, 4).toUpperCase();
    drawText(g, jobAbbr, (PAD + NAME_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });

    STAT_KEYS.forEach((k, i) => {
      drawText(g, String(stats[k]), (PAD + NAME_W + JOB_W + i * COL_W) * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
    });
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  return { tex, w: c.width, h: c.height };
}

// MenuHandle for integration (ARCHITECTURE: open(ctx) -> MenuHandle).
// shortcut: no interactive navigation yet — static render only; upgrade when in-game party menu is wired.
export function open(ctx) {
  const { THREE } = ctx;
  const { tex, w, h } = renderPartyMenu(THREE);
  const DISPLAY = 0.09;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const geo = new THREE.PlaneGeometry(w * DISPLAY, h * DISPLAY);
  const mesh = new THREE.Mesh(geo, mat);
  ctx.scene.add(mesh);

  return {
    mesh,
    dispose() {
      ctx.scene.remove(mesh);
      mat.dispose();
      geo.dispose();
      tex.dispose();
    },
  };
}