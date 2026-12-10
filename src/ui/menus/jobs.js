// m-ui-menus-jobs — free job switch outside battle (GDD §4/§9).
// Imports: src/ui/frames.js, src/data/jobs.js, src/core/progression.js.
import { frame } from '../frames.js';
import { JOBS } from '../../data/jobs.js';
import { switchJob } from '../../core/progression.js';
import { getState } from '../../core/state.js';
import { drawText } from '../../art/font.js';
import { PALETTE } from '../../art/palette.js';

// GDD §4: 5 jobs, free switch outside battle, resets CT to 0, clears job-scoped buffs.
// GDD §9: keeps level/EXP/learned abilities, recalculates stats from new job base+growth.
const STAT_KEYS = ['PA', 'MA', 'PAD', 'MAD', 'HP', 'MP', 'Spd'];
const ROLE = {
  Ashblade: 'Sword fighter, front line',
  Longshot: 'Archer, ranged striker',
  Hearthkeeper: 'Healer / support',
  Emberwright: 'Fire/element caster',
  Silkcut: 'Rogue / thief, flanker',
};

// Render the job switch menu onto a canvas at 2x scale (ART §9).
export function renderJobMenu(THREE, unit) {
  const S = 2;
  const ROW_H = 10 * S;
  const NAME_W = 12 * S;
  const STAT_COL = 6 * S;
  const PAD = 4 * S;
  const HEADER_H = 12 * S;
  const W = PAD * 2 + NAME_W + STAT_COL * STAT_KEYS.length;
  const jobNames = Object.keys(JOBS);
  const H = HEADER_H + PAD + ROW_H * jobNames.length + PAD;

  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, 'SWITCH JOB', 'panel');

  const headerY = HEADER_H - 3 * S;
  STAT_KEYS.forEach((k, i) => {
    drawText(g, k, PAD + NAME_W + i * STAT_COL + 2 * S, headerY, { colour: PALETTE['gold-light'], scale: 1, shadow: false });
  });

  jobNames.forEach((jobName, idx) => {
    const job = JOBS[jobName];
    const rowY = HEADER_H + PAD + idx * ROW_H;
    const isCurrent = unit.job === jobName.toLowerCase();

    // Job name (abbreviated), highlight current job.
    const abbr = jobName.slice(0, 3).toUpperCase();
    const nameColour = isCurrent ? PALETTE['ember-glow'] : PALETTE['gold-light'];
    drawText(g, abbr, PAD, rowY, { colour: nameColour, scale: 1, shadow: false });

    // Stats at current unit level.
    const g_ = unit.level - 1;
    STAT_KEYS.forEach((k, i) => {
      const val = job.base[k] + job.growths[i] * g_;
      drawText(g, String(val), PAD + NAME_W + i * STAT_COL + 2 * S, rowY, { colour: PALETTE.paper, scale: 1, shadow: false });
    });
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  return { tex, w: c.width, h: c.height };
}

// MenuHandle for integration (ARCHITECTURE: open(ctx) -> MenuHandle).
// shortcut: no interactive job selection yet — static render only; upgrade when in-game wired.
export function open(ctx) {
  const { THREE, unit } = ctx;
  const { tex, w, h } = renderJobMenu(THREE, unit || getState().party[0]);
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