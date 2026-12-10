// m-render-vfx — Effect spawner and damage numbers on battle events (ART §8).
// Exports: attachVfx(scene) -> {dispose()}. Imports only three, art/effects.js, core/events.js.
import * as THREE from 'three';
import { effectTexture } from '../art/effects.js';
import { PALETTE } from '../art/palette.js';
import { on } from '../core/events.js';

const TILE = 1;
const G = -6; // gravity (ART §8 sword sparks); other effects override per-recipe.

// Per-kind recipe constants: n=count, size=px, life=ms, speed, grav, rise, wobble, col=[from,to], additive.
const RECIPES = {
  hit:  { n: 8,  size: 2, life: 250, speed: 3,   grav: G,    col: ['ember-glow', 'gold-light'], additive: true, flash: true },
  ice:  { n: 10, size: 2, life: 400, speed: 2.5, grav: -4,   col: ['water-light', 'water-foam'], additive: true },
  heal: { n: 10, size: 2, life: 900, speed: 0,   rise: 0.8, wobble: 0.2, col: ['holy', 'white'], additive: true },
  dark: { n: 10, size: 2, life: 600, speed: 0,   fall: 0.5, wobble: 0.2, spiral: 4, col: ['purple', 'ink'], additive: false },
  poison: { n: 6, size: 2, life: 800, speed: 0,  rise: 0.5, wobble: 0.3, col: ['teal', 'teal-light'], additive: false, perSec: true },
  levelup: { n: 20, size: 2, life: 1200, speed: 0, rise: 2.0, col: ['gold-light', 'holy'], additive: true },
  ko:   { n: 8,  size: 2, life: 500, speed: 1.5, grav: -2,   col: ['paper', 'paper'], alpha: 0.5, additive: false },
  fire: { n: 12, size: 3, life: 700, speed: 0,   rise: 1.2, wobble: 0.3, col: ['lava-dark', 'ember-glow'], additive: true },
};

const ABILITY_KIND = {
  fire: 'fire', burn: 'fire', flame: 'fire',
  ice: 'ice', frost: 'ice', blizzard: 'ice',
  heal: 'heal', cure: 'heal',
  holy: 'levelup', light: 'heal',
  dark: 'dark', shadow: 'dark', drain: 'dark',
  poison: 'poison', poison_fog: 'poison',
  lightning: 'hit', bolt: 'hit', thunder: 'hit',
};

function tilePos(unitId, units, heights) {
  const u = units.get(unitId);
  if (u) {
    const h = heights ? heights[u.pos.y]?.[u.pos.x] ?? 0 : 0;
    return new THREE.Vector3((u.pos.x + 0.5) * TILE, h + 1, (u.pos.y + 0.5) * TILE);
  }
  return new THREE.Vector3(0, 1, 0);
}

function makeNumber(amount, crit) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.font = `bold ${crit ? 72 : 56}px monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = PALETTE.ink;
  const txt = crit ? `${amount}!` : String(amount);
  g.strokeText(txt, 128, 48);
  g.fillStyle = crit ? PALETTE['ui-amber'] : PALETTE['ui-red'];
  g.fillText(txt, 128, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  return tex;
}

export function attachVfx(scene, opts = {}) {
  const units = opts.units || new Map();
  const heights = opts.heights || null;
  const bursts = [];   // active particle bursts
  const numbers = [];  // active damage numbers
  const flashes = [];  // 1-frame flash quads

  const pointMat = new THREE.PointsMaterial({
    size: 6, sizeAttenuation: false,
    vertexColors: true, transparent: true, depthWrite: false,
  });

  function burst(kind, pos, mul = 1) {
    const r = RECIPES[kind] || RECIPES.hit;
    const n = Math.max(1, Math.round(r.n * mul));
    const positions = new Float32Array(n * 3);
    const velocities = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const c0 = new THREE.Color(PALETTE[r.col[0]]);
    const c1 = new THREE.Color(PALETTE[r.col[1]]);
    for (let i = 0; i < n; i++) {
      positions[i * 3] = pos.x; positions[i * 3 + 1] = pos.y; positions[i * 3 + 2] = pos.z;
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      velocities[i * 3] = Math.cos(a) * r.speed * (0.7 + Math.random() * 0.6);
      velocities[i * 3 + 1] = r.rise || 0;
      velocities[i * 3 + 2] = Math.sin(a) * r.speed * (0.7 + Math.random() * 0.6);
      if (r.fall) velocities[i * 3 + 1] = -r.fall;
      if (r.spiral) velocities[i * 3] += Math.cos(a + Math.PI / 2) * r.spiral;
      if (r.wobble) velocities[i * 3] += (Math.random() - 0.5) * r.wobble * 2;
      if (r.wobble) velocities[i * 3 + 2] += (Math.random() - 0.5) * r.wobble * 2;
      const c = c0.clone().lerp(c1, Math.random());
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = pointMat.clone();
    mat.blending = r.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    mat.opacity = r.alpha ?? 1;
    mat.map = effectTexture(r.additive ? 'sparks' : 'dust');
    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    bursts.push({ pts, geo, mat, vel: velocities, life: r.life / 1000, age: 0, grav: r.grav || 0, n });
    if (r.flash) flashAt(pos);
  }

  function flashAt(pos) {
    const geo = new THREE.PlaneGeometry(0.5, 0.5);
    const mat = new THREE.MeshBasicMaterial({
      map: effectTexture('flash'), transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    scene.add(mesh);
    flashes.push({ mesh, geo, mat, life: 0.1, age: 0 });
  }

  function number(pos, amount, crit) {
    const tex = makeNumber(amount, crit);
    const geo = new THREE.PlaneGeometry(2, 0.75);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos).add(new THREE.Vector3(0, 0.6, 0));
    mesh.renderOrder = 999;
    scene.add(mesh);
    numbers.push({ mesh, geo, mat, tex, life: 0.8, age: 0, rise: 1.2 });
  }

  const offs = [
    on('unit:damaged', (p) => {
      const pos = tilePos(p.unitId, units, heights);
      if (p.killed) burst('ko', pos);
      else burst('hit', pos);
      number(pos, p.amount, p.crit);
    }),
    on('unit:healed', (p) => {
      const pos = tilePos(p.unitId, units, heights);
      burst('heal', pos);
      number(pos, p.amount, false);
    }),
    on('unit:ko', (p) => burst('ko', tilePos(p.unitId, units, heights))),
    on('ability:cast', (p) => {
      const pos = tilePos(p.targetId ?? p.unitId, units, heights);
      const kind = ABILITY_KIND[p.abilityId] || 'hit';
      burst(kind, pos);
    }),
    on('level:up', (p) => {
      const pos = tilePos(p.unitId, units, heights);
      burst('levelup', pos);
      flashAt(pos);
    }),
  ];

  function update(dt) {
    // particle bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.age += dt;
      const pos = b.geo.attributes.position.array;
      for (let j = 0; j < b.n; j++) {
        b.vel[j * 3 + 1] += b.grav * dt;
        pos[j * 3] += b.vel[j * 3] * dt;
        pos[j * 3 + 1] += b.vel[j * 3 + 1] * dt;
        pos[j * 3 + 2] += b.vel[j * 3 + 2] * dt;
      }
      b.geo.attributes.position.needsUpdate = true;
      b.mat.opacity = Math.max(0, 1 - b.age / b.life);
      if (b.age >= b.life) {
        scene.remove(b.pts); b.geo.dispose(); b.mat.dispose();
        bursts.splice(i, 1);
      }
    }
    // damage numbers (rise + fade, billboard)
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      n.age += dt;
      n.mesh.position.y += n.rise * dt;
      n.mat.opacity = Math.max(0, 1 - n.age / n.life);
      if (n.age >= n.life) {
        scene.remove(n.mesh); n.geo.dispose(); n.mat.dispose(); n.tex.dispose();
        numbers.splice(i, 1);
      }
    }
    // flashes (1-frame, then fade fast)
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.age += dt;
      if (f.age > f.life) {
        scene.remove(f.mesh); f.geo.dispose(); f.mat.dispose();
        flashes.splice(i, 1);
      }
    }
    // billboards face camera
    if (opts.camera) {
      for (const n of numbers) n.mesh.quaternion.copy(opts.camera.quaternion);
      for (const f of flashes) f.mesh.quaternion.copy(opts.camera.quaternion);
    }
  }

  return {
    update,
    burst,
    number,
    bursts,
    numbers,
    flashes,
    dispose() {
      offs.forEach(off => off());
      bursts.forEach(b => { scene.remove(b.pts); b.geo.dispose(); b.mat.dispose(); });
      numbers.forEach(n => { scene.remove(n.mesh); n.geo.dispose(); n.mat.dispose(); n.tex.dispose(); });
      flashes.forEach(f => { scene.remove(f.mesh); f.geo.dispose(); f.mat.dispose(); });
      bursts.length = numbers.length = flashes.length = 0;
    },
  };
}