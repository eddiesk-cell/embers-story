import { PALETTE } from '../palette.js';
import { bodyPart } from './body.js';

const HUMANS = {
  'compact-soldier': { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']] },
  'compact-crossbow': { cloth: [PALETTE.ink, PALETTE['wood-mid'], PALETTE['stone-light']] },
  'compact-war-priest': { cloth: [PALETTE.slate, PALETTE['stone-mid'], PALETTE.ink] },
  'cinder-knight': { cloth: [PALETTE.ink, PALETTE.slate, PALETTE['stone-mid']] },
  'hollow-warden': { cloth: [PALETTE['lava-dark'], PALETTE['lava-mid'], PALETTE['lava-light']], boss: true },
};

const CREATURES = {
  emberwolf: { w: 48, h: 32, eyes: PALETTE['ember-glow'], cloth: PALETTE.slate },
  'moss-toad': { w: 32, h: 32, eyes: 'water-light', cloth: PALETTE['moss-mid'] },
  'ash-wraith': { w: 32, h: 32, eyes: 'water-light', cloth: PALETTE['stone-mid'] },
  'bridge-troll': { w: 48, h: 48, eyes: PALETTE.red, cloth: PALETTE['dirt-mid'] },
  'ember-sentinel': { w: 32, h: 32, eyes: PALETTE['ember-glow'], cloth: PALETTE['stone-mid'] },
  'hollow-warden': null,
};

const WARDEN_CLOTH = [
  [PALETTE['lava-dark'], PALETTE['lava-mid'], PALETTE['lava-light']],
  [PALETTE['lava-mid'], PALETTE['lava-light'], PALETTE['ember-glow']],
  [PALETTE['lava-light'], PALETTE['ember-glow'], PALETTE.holy],
];

const cache = new Map();

function adjust(color, f) {
  const n = parseInt(color.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
const lighten = (c) => adjust(c, 1.35);
const darken = (c) => adjust(c, 0.6);

function px(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

function outline(g, pts) {
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(pts[0][0] + 0.5, pts[0][1] + 0.5);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + 0.5, pts[i][1] + 0.5);
  g.closePath();
  g.stroke();
}

function fillPoly(g, pts, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(pts[0][0] + 0.5, pts[0][1] + 0.5);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + 0.5, pts[i][1] + 0.5);
  g.closePath();
  g.fill();
}

function creatureCanvas(def, frame) {
  const c = document.createElement('canvas');
  c.width = def.w; c.height = def.h;
  const g = c.getContext('2d');
  const dark = def.cloth, mid = lighten(dark), light = lighten(mid);
  const w = def.w, h = def.h;
  const bob = frame === 2 ? 1 : 0;

  if (def === CREATURES.emberwolf) {
    const dark = PALETTE.slate, mid = lighten(PALETTE.slate), light = lighten(mid);
    const bob = frame === 2 ? 1 : 0;
    // Arched back: poly from tail to head
    fillPoly(g, [[8,20+bob],[14,14+bob],[22,12+bob],[30,14+bob],[36,16+bob],[38,20+bob],[36,22+bob],[14,22+bob]], mid);
    outline(g, [[8,20+bob],[14,14+bob],[22,12+bob],[30,14+bob],[36,16+bob],[38,20+bob],[36,22+bob],[14,22+bob]]);
    // lava-mid stripes along back
    for (let i = 0; i < 4; i++) px(g, 16+i*5, 13+bob, 2, 2, PALETTE['lava-mid']);
    // Pointed snout
    fillPoly(g, [[36,16+bob],[40,17+bob],[42,19+bob],[40,21+bob],[36,22+bob]], dark);
    outline(g, [[36,16+bob],[40,17+bob],[42,19+bob],[40,21+bob],[36,22+bob]]);
    // 2 ears
    fillPoly(g, [[30,14+bob],[28,10+bob],[32,12+bob]], dark);
    outline(g, [[30,14+bob],[28,10+bob],[32,12+bob]]);
    fillPoly(g, [[34,14+bob],[33,10+bob],[36,12+bob]], dark);
    outline(g, [[34,14+bob],[33,10+bob],[36,12+bob]]);
    // Bushy tail up
    fillPoly(g, [[8,20+bob],[6,14+bob],[4,10+bob],[6,8+bob],[8,12+bob],[10,16+bob]], mid);
    outline(g, [[8,20+bob],[6,14+bob],[4,10+bob],[6,8+bob],[8,12+bob],[10,16+bob]]);
    px(g, 5, 9+bob, 2, 2, lighten(mid)); // tail highlight
    // 4 thin legs mid-stride
    for (let i = 0; i < 4; i++) {
      const lx = 14 + i * 7;
      const off = (i % 2 === 0) ? 2 : -2;
      fillPoly(g, [[lx,22+bob],[lx+2,22+bob],[lx+3+off,30+bob],[lx+off,30+bob]], dark);
      outline(g, [[lx,22+bob],[lx+2,22+bob],[lx+3+off,30+bob],[lx+off,30+bob]]);
    }
    // ember-glow eyes 2px
    px(g, 38, 17+bob, 2, 2, PALETTE['ember-glow']);
    px(g, 36, 17+bob, 2, 2, PALETTE['ember-glow']);
    return c;
  }

  if (def === CREATURES['moss-toad']) {
    const dark = PALETTE['moss-mid'], mid = lighten(PALETTE['moss-mid']), light = lighten(mid);
    const bob = frame === 2 ? 1 : 0;
    // Squat round body
    fillPoly(g, [[10,24+bob],[12,18+bob],[16,14+bob],[20,13+bob],[24,14+bob],[28,18+bob],[30,24+bob],[28,28+bob],[12,28+bob]], mid);
    outline(g, [[10,24+bob],[12,18+bob],[16,14+bob],[20,13+bob],[24,14+bob],[28,18+bob],[30,24+bob],[28,28+bob],[12,28+bob]]);
    // Wide mouth line
    px(g, 14, 22+bob, 12, 2, darken(mid));
    // Bulging eyes on top
    fillPoly(g, [[14,14+bob],[16,12+bob],[18,14+bob],[16,16+bob]], light);
    outline(g, [[14,14+bob],[16,12+bob],[18,14+bob],[16,16+bob]]);
    fillPoly(g, [[22,14+bob],[24,12+bob],[26,14+bob],[24,16+bob]], light);
    outline(g, [[22,14+bob],[24,12+bob],[26,14+bob],[24,16+bob]]);
    px(g, 15, 13+bob, 2, 2, PALETTE['water-light']);
    px(g, 23, 13+bob, 2, 2, PALETTE['water-light']);
    // Moss speckles
    px(g, 13, 20+bob, 1, 1, PALETTE['moss-dark']);
    px(g, 18, 18+bob, 1, 1, PALETTE['moss-dark']);
    px(g, 24, 20+bob, 1, 1, PALETTE['moss-dark']);
    px(g, 20, 24+bob, 1, 1, PALETTE['moss-dark']);
    px(g, 26, 22+bob, 1, 1, PALETTE['moss-dark']);
    // 4 stubby legs
    for (let i = 0; i < 4; i++) {
      const lx = 12 + i * 5;
      fillPoly(g, [[lx,28+bob],[lx+2,28+bob],[lx+2,30+bob],[lx,30+bob]], dark);
      outline(g, [[lx,28+bob],[lx+2,28+bob],[lx+2,30+bob],[lx,30+bob]]);
    }
    return c;
  }

  if (def === CREATURES['ash-wraith']) {
    const dark = PALETTE['stone-mid'], mid = lighten(PALETTE['stone-mid']), light = lighten(mid);
    const bob = frame === 2 ? 1 : 0;
    // Floating hooded shape: tall hood tapering to wisps
    fillPoly(g, [[12,6+bob],[16,4+bob],[20,4+bob],[24,6+bob],[26,12+bob],[26,20+bob],[24,26+bob],[22,28+bob],[20,30+bob],[18,30+bob],[16,28+bob],[14,26+bob],[12,20+bob],[12,12+bob]], mid);
    outline(g, [[12,6+bob],[16,4+bob],[20,4+bob],[24,6+bob],[26,12+bob],[26,20+bob],[24,26+bob],[22,28+bob],[20,30+bob],[18,30+bob],[16,28+bob],[14,26+bob],[12,20+bob],[12,12+bob]]);
    // Ragged hem: wisps at bottom
    for (let i = 0; i < 4; i++) {
      const wx = 15 + i * 3;
      fillPoly(g, [[wx,30+bob],[wx+1,32+bob],[wx+2,30+bob]], dark);
    }
    // Hood opening (dark interior)
    fillPoly(g, [[14,8+bob],[18,6+bob],[22,8+bob],[22,14+bob],[18,16+bob],[14,14+bob]], dark);
    outline(g, [[14,8+bob],[18,6+bob],[22,8+bob],[22,14+bob],[18,16+bob],[14,14+bob]]);
    // water-light eyes 2px
    px(g, 16, 10+bob, 2, 2, PALETTE['water-light']);
    px(g, 20, 10+bob, 2, 2, PALETTE['water-light']);
    // rim-light on top
    px(g, 16, 4+bob, 4, 1, light);
    return c;
  }

  if (def === CREATURES['bridge-troll']) {
    const dark = PALETTE['dirt-mid'], mid = lighten(PALETTE['dirt-mid']), light = lighten(mid);
    const bob = frame === 2 ? 1 : 0;
    // Hunched body: big rounded back, low center of gravity
    fillPoly(g, [[12,40+bob],[14,30+bob],[18,24+bob],[24,22+bob],[30,24+bob],[34,30+bob],[36,40+bob],[34,44+bob],[14,44+bob]], mid);
    outline(g, [[12,40+bob],[14,30+bob],[18,24+bob],[24,22+bob],[30,24+bob],[34,30+bob],[36,40+bob],[34,44+bob],[14,44+bob]]);
    // Small head tucked low between shoulders
    fillPoly(g, [[18,22+bob],[20,18+bob],[24,18+bob],[26,22+bob],[24,24+bob],[20,24+bob]], dark);
    outline(g, [[18,22+bob],[20,18+bob],[24,18+bob],[26,22+bob],[24,24+bob],[20,24+bob]]);
    // red eyes 2px
    px(g, 20, 20+bob, 2, 2, PALETTE.red);
    px(g, 24, 20+bob, 2, 2, PALETTE.red);
    // Huge forearms reaching to ground with knuckles
    fillPoly(g, [[12,40+bob],[10,44+bob],[8,46+bob],[10,48+bob],[14,46+bob],[14,42+bob]], dark);
    outline(g, [[12,40+bob],[10,44+bob],[8,46+bob],[10,48+bob],[14,46+bob],[14,42+bob]]);
    fillPoly(g, [[36,40+bob],[38,44+bob],[40,46+bob],[38,48+bob],[34,46+bob],[34,42+bob]], dark);
    outline(g, [[36,40+bob],[38,44+bob],[40,46+bob],[38,48+bob],[34,46+bob],[34,42+bob]]);
    // Knuckle bumps on ground
    px(g, 8, 46+bob, 3, 2, mid);
    px(g, 37, 46+bob, 3, 2, mid);
    // 2 short stubby legs
    fillPoly(g, [[18,44+bob],[21,44+bob],[21,48+bob],[18,48+bob]], dark);
    outline(g, [[18,44+bob],[21,44+bob],[21,48+bob],[18,48+bob]]);
    fillPoly(g, [[27,44+bob],[30,44+bob],[30,48+bob],[27,48+bob]], dark);
    outline(g, [[27,44+bob],[30,44+bob],[30,48+bob],[27,48+bob]]);
    return c;
  }

  if (def === CREATURES['ember-sentinel']) {
    const dark = PALETTE['stone-mid'], mid = lighten(PALETTE['stone-mid']), light = lighten(mid);
    const bob = frame === 2 ? 1 : 0;
    // Stone construct: irregular blocky body with cracked plates
    fillPoly(g, [[10,14+bob],[22,14+bob],[24,18+bob],[24,26+bob],[22,30+bob],[10,30+bob],[8,26+bob],[8,18+bob]], mid);
    outline(g, [[10,14+bob],[22,14+bob],[24,18+bob],[24,26+bob],[22,30+bob],[10,30+bob],[8,26+bob],[8,18+bob]]);
    // lava-light glowing seams (cracks) - vertical glowing lines
    px(g, 12, 16+bob, 1, 12, PALETTE['lava-light']);
    px(g, 16, 18+bob, 1, 10, PALETTE['lava-light']);
    px(g, 20, 16+bob, 1, 8, PALETTE['lava-light']);
    // Crack patterns (ink lines) - horizontal cracks
    px(g, 10, 20+bob, 3, 1, PALETTE.ink);
    px(g, 15, 22+bob, 4, 1, PALETTE.ink);
    px(g, 19, 18+bob, 3, 1, PALETTE.ink);
    px(g, 11, 26+bob, 2, 1, PALETTE.ink);
    // ember-glow eyes 2px
    px(g, 13, 15+bob, 2, 2, PALETTE['ember-glow']);
    px(g, 19, 15+bob, 2, 2, PALETTE['ember-glow']);
    // 2 stubby legs
    fillPoly(g, [[12,30+bob],[15,30+bob],[15,34+bob],[12,34+bob]], dark);
    outline(g, [[12,30+bob],[15,30+bob],[15,34+bob],[12,34+bob]]);
    fillPoly(g, [[19,30+bob],[22,30+bob],[22,34+bob],[19,34+bob]], dark);
    outline(g, [[19,30+bob],[22,30+bob],[22,34+bob],[19,34+bob]]);
    return c;
  }

  return c;
}

function wardenCanvas(phase, frame) {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 64;
  const g = c.getContext('2d');
  const [dark, mid, light] = WARDEN_CLOTH[Math.min(phase, 2)];
  const bob = frame === 2 ? 1 : 0;

  // Tall armoured figure: torso
  fillPoly(g, [[14,24+bob],[34,24+bob],[36,28+bob],[36,48+bob],[34,52+bob],[14,52+bob],[12,48+bob],[12,28+bob]], dark);
  outline(g, [[14,24+bob],[34,24+bob],[36,28+bob],[36,48+bob],[34,52+bob],[14,52+bob],[12,48+bob],[12,28+bob]]);
  // Cape (torn in phase 2+)
  fillPoly(g, [[12,24+bob],[10,28+bob],[8,40+bob],[10,52+bob],[14,56+bob],[16,52+bob],[16,28+bob]], mid);
  outline(g, [[12,24+bob],[10,28+bob],[8,40+bob],[10,52+bob],[14,56+bob],[16,52+bob],[16,28+bob]]);
  if (phase >= 1) {
    // Torn cape: missing chunks
    px(g, 8, 34+bob, 3, 4, PALETTE.black);
    px(g, 9, 42+bob, 2, 3, PALETTE.black);
  }

  // Horned helm: tall helmet with horns
  fillPoly(g, [[16,8+bob],[32,8+bob],[34,12+bob],[34,22+bob],[32,24+bob],[16,24+bob],[14,22+bob],[14,12+bob]], dark);
  outline(g, [[16,8+bob],[32,8+bob],[34,12+bob],[34,22+bob],[32,24+bob],[16,24+bob],[14,22+bob],[14,12+bob]]);
  // 2px crown accent in ember-glow (ART §3 bosses)
  px(g, 16, 4+bob, 2, 4, PALETTE['ember-glow']);
  px(g, 30, 4+bob, 2, 4, PALETTE['ember-glow']);
  // Horns
  fillPoly(g, [[14,12+bob],[12,6+bob],[10,2+bob],[14,4+bob],[16,8+bob]], mid);
  outline(g, [[14,12+bob],[12,6+bob],[10,2+bob],[14,4+bob],[16,8+bob]]);
  fillPoly(g, [[34,12+bob],[36,6+bob],[38,2+bob],[34,4+bob],[32,8+bob]], mid);
  outline(g, [[34,12+bob],[36,6+bob],[38,2+bob],[34,4+bob],[32,8+bob]]);

  // Glowing visor
  fillPoly(g, [[18,14+bob],[30,14+bob],[30,18+bob],[18,18+bob]], PALETTE.black);
  outline(g, [[18,14+bob],[30,14+bob],[30,18+bob],[18,18+bob]]);
  px(g, 20, 15+bob, 2, 2, light);
  px(g, 26, 15+bob, 2, 2, light);

  // Cracks on torso (phase 2+ damage)
  if (phase >= 2) {
    px(g, 18, 30+bob, 1, 8, PALETTE.ink);
    px(g, 24, 32+bob, 1, 6, PALETTE.ink);
    px(g, 30, 28+bob, 1, 10, PALETTE.ink);
  }

  // Brighter glow in phase 3
  if (phase >= 2) {
    px(g, 14, 24+bob, 1, 28, PALETTE['ember-glow']);
    px(g, 34, 24+bob, 1, 28, PALETTE['ember-glow']);
    px(g, 22, 36+bob, 4, 4, PALETTE.holy); // chest ember brighter
  }

  // Legs
  fillPoly(g, [[18,52+bob],[22,52+bob],[22,60+bob],[18,60+bob]], darken(dark));
  outline(g, [[18,52+bob],[22,52+bob],[22,60+bob],[18,60+bob]]);
  fillPoly(g, [[26,52+bob],[30,52+bob],[30,60+bob],[26,60+bob]], darken(dark));
  outline(g, [[26,52+bob],[30,52+bob],[30,60+bob],[26,60+bob]]);

  return c;
}

function renderHuman(id, dir, frame, phase) {
  if (HUMANS[id].boss) {
    const c = wardenCanvas(phase, frame);
    // 1px red shoulder marker on left shoulder
    px(c.getContext('2d'), 13, 23, 1, 1, PALETTE.red);
    return c;
  }
  const img = bodyPart('ashblade', dir, frame);
  const c = document.createElement('canvas');
  c.width = 32; c.height = 48;
  const g = c.getContext('2d');
  g.putImageData(img, 0, 0);
  const d = g.getImageData(0, 0, 32, 48);
  const swap = HUMANS[id].cloth;
  const bandOf = (l) => (l < 45 ? 0 : l < 110 ? 1 : 2);
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue;
    const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2];
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    const sat = mx ? (mx - mn) / mx : 0;
    let h = 0;
    if (mx !== mn) {
      if (mx === r) h = (60 * ((gg - b) / (mx - mn)) + 360) % 360;
      else if (mx === gg) h = 60 * ((b - r) / (mx - mn)) + 120;
      else h = 60 * ((r - gg) / (mx - mn)) + 240;
    }
    const isCloth = sat > 0.15 && h >= 200 && h <= 260;
    if (!isCloth) continue;
    const band = bandOf(r * 0.3 + gg * 0.59 + b * 0.11);
    const col = swap[band];
    d.data[i] = parseInt(col.slice(1, 3), 16);
    d.data[i + 1] = parseInt(col.slice(3, 5), 16);
    d.data[i + 2] = parseInt(col.slice(5, 7), 16);
  }
  g.putImageData(d, 0, 0);
  // 1px red shoulder marker on left shoulder (viewer's left = character's right)
  px(g, 9, 13, 1, 1, PALETTE.red);
  return c;
}

export function enemySprite(id, dir, frame) {
  const f = (frame | 0) % 4;
  const d = MIRROR_DIR(dir);
  const key = `${id}|${d}|${f}`;
  if (cache.has(key)) {
    const src = cache.get(key);
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    out.getContext('2d').drawImage(src, 0, 0);
    return { canvas: out, width: src.width, height: src.height, frames: 4 };
  }
  const phase = id === 'hollow-warden' ? 1 + (f % 3) : 0;
  const c = HUMANS[id] ? renderHuman(id, d, f, phase) : creatureCanvas(CREATURES[id] || CREATURES['emberwolf'], f);
  cache.set(key, c);
  return enemySprite(id, dir, frame);
}

const MIRROR = { right: 'front', left: 'back' };
function MIRROR_DIR(dir) {
  return MIRROR[dir] || dir || 'front';
}