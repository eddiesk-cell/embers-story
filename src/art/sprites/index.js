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

const BOSS_TRIO = {
  'boss-ember': { '#5c2e6e': '#c23c14', '#8a5aa0': '#ffa02e', '#16101c': '#5a1408' },
  'boss-water': { '#1e2c5a': '#2e6a8a', '#2e4a9a': '#6ab4d0', '#5c82d0': '#1e3a52' },
};

const SWAPS = {
  enemy: { '#241c2c': '#241c2c', '#3a3444': '#3a3444', '#5c5670': '#5c5670', '#16101c': '#241c2c' },
  ...BOSS_TRIO,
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
      for (const layer of [bodyPart(job, dir, f), clothesPart('armor', job, dir, f), clothesPart('helm', job, dir, f), weaponPart(DEFAULT[job] ?? 'sword', dir, f)]) {
        const t = document.createElement('canvas');
        t.width = W;
        t.height = H;
        t.getContext('2d').putImageData(layer, 0, 0);
        g.drawImage(t, 0, 0);
      }
      frames[dir].push(c);
    }
  }
  return { width: W, height: H, ms: MS, frames };
}

export function frameCount(dir) {
  return FRAMES;
}

export function swapPalette(sheet, team) {
  const map = SWAPS[team];
  const out = { width: sheet.width, height: sheet.height, ms: sheet.ms, frames: {} };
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