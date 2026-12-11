import { bodyPart } from './body.js';
import { clothesPart } from './clothes.js';
import { weaponPart } from './weapons.js';
import { enemySprite } from './enemies.js';
import { PALETTE } from '../palette.js';

const W = 32, H = 48, MS = 160;
const DIRS = ['front', 'back'];
const FRAMES = 4;

const DEFAULT = {
  ashblade: 'sword',
  longshot: 'bow',
  hearthkeeper: 'rod',
  emberwright: 'staff',
  silkcut: 'dagger',
};

const ENEMIES = new Set([
  'compact-soldier', 'compact-crossbow', 'compact-war-priest',
  'cinder-knight', 'hollow-warden', 'emberwolf', 'moss-toad',
  'ash-wraith', 'bridge-troll', 'ember-sentinel',
]);

// Job cloth trio [dark, mid, light] (same as clothes.js, from PALETTE).
const JOB_TRIO = {
  ashblade: [PALETTE['cloth-navy'], PALETTE.blue, PALETTE['blue-light']],
  longshot: [PALETTE['cloth-green'], PALETTE.teal, PALETTE['teal-light']],
  hearthkeeper: [PALETTE['gold-light'], PALETTE.holy, PALETTE.paper],
  emberwright: [PALETTE['cloth-plum'], PALETTE.purple, PALETTE['purple-light']],
  silkcut: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']],
};

// Team cloth trio [dark, mid, light].
const TEAM_TRIO = {
  enemy: ['#241c2c', '#3a3444', '#5c5670'],
  'boss-ember': ['#5a1408', '#c23c14', '#ffa02e'],
  'boss-water': ['#1e3a52', '#2e6a8a', '#6ab4d0'],
};

export function unitSprite(job, equip = {}) {
  const frames = {};
  for (const dir of DIRS) {
    frames[dir] = [];
    for (let f = 0; f < FRAMES; f++) {
      if (ENEMIES.has(job)) {
        frames[dir].push(enemySprite(job, dir, f).canvas);
        continue;
      }
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      const layers = [bodyPart(job, dir, f), clothesPart('armor', job, dir, f), clothesPart('helm', job, dir, f), weaponPart(DEFAULT[job] ?? 'sword', dir, f)];
      // Back view: weapon under the body. Front: weapon on top.
      if (dir === 'back') layers.unshift(layers.pop());
      for (const layer of layers) {
        const t = document.createElement('canvas');
        t.width = W;
        t.height = H;
        t.getContext('2d').putImageData(layer, 0, 0);
        g.drawImage(t, 0, 0);
      }
      frames[dir].push(c);
    }
  }
  return { width: W, height: H, ms: MS, job, frames };
}

export function frameCount(dir) {
  return FRAMES;
}

export function swapPalette(sheet, team) {
  const out = { width: sheet.width, height: sheet.height, ms: sheet.ms, job: sheet.job, frames: {} };
  const jobTrio = JOB_TRIO[sheet.job];
  const teamTrio = TEAM_TRIO[team];
  const map = jobTrio && teamTrio ? {
    [jobTrio[0]]: teamTrio[0],
    [jobTrio[1]]: teamTrio[1],
    [jobTrio[2]]: teamTrio[2],
  } : null;
  for (const dir of DIRS) {
    out.frames[dir] = (sheet.frames[dir] ?? []).map((src) => {
      if (!map) return src;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      const d = g.getImageData(0, 0, W, H);
      for (let i = 0; i < d.data.length; i += 4) {
        const hex = '#' + [d.data[i], d.data[i + 1], d.data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
        const rep = map[hex];
        if (rep) {
          d.data[i] = parseInt(rep.slice(1, 3), 16);
          d.data[i + 1] = parseInt(rep.slice(3, 5), 16);
          d.data[i + 2] = parseInt(rep.slice(5, 7), 16);
        }
      }
      g.putImageData(d, 0, 0);
      if (team === 'enemy') px(g, 9, 13, 1, 1, PALETTE.red);
      return c;
    });
  }
  return out;
}

function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}