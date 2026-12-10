// m-render-units — unit sprites as billboards on tiles: facing + move animation (ART §3/§4).
// Exports: unitView(unit, scene) -> {sync(b), dispose()}. Imports three, art/sprites/index.js, battle/grid.js.
import * as THREE from 'three';
import { unitSprite, swapPalette } from '../art/sprites/index.js';
import { facingBonus } from '../battle/grid.js';

// ART §4: sprite quad 1.0x1.5 world units; idle 4 frames x 160ms, walk 6 frames x 110ms.
// facing char -> sprite dir + canvas x-flip (only front/back sheets exist; left/right mirror at draw time).
const W = 1.0, H = 1.5;
const IDLE = { frames: 4, ms: 160 };
const WALK = { frames: 6, ms: 110 };
const FACE = { N: ['back', false], S: ['front', false], E: ['back', true], W: ['front', true] };

export function unitView(unit, scene, heights) {
  const job = String(unit.job ?? 'ashblade').toLowerCase();
  let sheet = unitSprite(job);
  if (unit.team === 'enemy' || unit.side === 'enemy') sheet = swapPalette(sheet, 'enemy');
  const texCache = new Map();

  function texture(dir, frame, flip) {
    const key = dir + ':' + frame + ':' + flip;
    if (texCache.has(key)) return texCache.get(key);
    const src = sheet.frames[dir][frame % sheet.frames[dir].length];
    const c = document.createElement('canvas');
    c.width = W * 32; c.height = H * 48;
    const g = c.getContext('2d');
    if (flip) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    texCache.set(key, t);
    return t;
  }

  const geo = new THREE.PlaneGeometry(W, H);
  const mat = new THREE.MeshStandardMaterial({
    map: texture('front', 0, false), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide,
  });
  mat.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.userData.unitId = unit.id;
  const tileTop = (x, y) => (heights && heights[y] && heights[y][x] != null ? heights[y][x] : 0);
  let tile = { x: unit.x | 0, y: unit.y | 0 };
  mesh.position.set(tile.x + 0.5, tileTop(tile.x, tile.y) + H / 2, tile.y + 0.5);
  scene.add(mesh);

  let facing = unit.facing ?? 'S';
  let animT = 0;
  let moving = false;
  let lunging = false, lungeT = 0, lungeDir = { x: 0, z: 0 };
  let flashing = false, flashT = 0, shaking = false, shakeT = 0;
  const from = { x: mesh.position.x, z: mesh.position.z, y: mesh.position.y };
  let to = { x: mesh.position.x, z: mesh.position.z, y: mesh.position.y };

  function lunge(dx, dz) {
    lungeDir = { x: dx, z: dz };
    lunging = true;
    lungeT = 0;
  }

  function hit() {
    flashing = true;
    flashT = 0;
    shaking = true;
    shakeT = 0;
  }

  // sync(b, dt): live battle units keep tile in u.x/u.y (battle/units.js); walk tile -> tile.
  // dt in seconds (default 1/60) so a step lasts WALK.frames * WALK.ms / 1000 s.
  function sync(b, dt = 1 / 60) {
    const u = unit;
    if (b && b.units) {
      const live = b.units.find((x) => x.id === u.id);
      if (live) Object.assign(u, live);
    }
    const nx = u.x | 0, ny = u.y | 0;
    if (nx !== tile.x || ny !== tile.y) {
      const dx = nx - tile.x, dy = ny - tile.y;
      facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N');
      tile = { x: nx, y: ny };
      from.x = mesh.position.x; from.y = mesh.position.y; from.z = mesh.position.z;
      to.x = nx + 0.5; to.y = tileTop(nx, ny) + H / 2; to.z = ny + 0.5;
      moving = true;
      animT = 0;
    }
    if (moving) {
      animT += dt;
      const stepS = (WALK.frames * WALK.ms) / 1000;
      const f = Math.min(animT / stepS, 1);
      mesh.position.x = from.x + (to.x - from.x) * f;
      mesh.position.z = from.z + (to.z - from.z) * f;
      mesh.position.y = from.y + (to.y - from.y) * f + Math.sin(f * Math.PI) * 0.1;
      const wf = Math.floor((animT / WALK.ms) * WALK.frames) % WALK.frames;
      mat.map = texture(FACE[facing][0], wf, FACE[facing][1]);
      mat.needsUpdate = true;
      if (f >= 1) { moving = false; animT = 0; }
    } else if (lunging) {
      lungeT += dt;
      const lungeS = 0.3;
      const lf = Math.min(lungeT / lungeS, 1);
      const ease = Math.sin(lf * Math.PI) * 0.3;
      mesh.position.x = to.x + lungeDir.x * ease;
      mesh.position.z = to.z + lungeDir.z * ease;
      const f = Math.floor((lungeT / IDLE.ms) * IDLE.frames) % IDLE.frames;
      mat.map = texture(FACE[facing][0], f, FACE[facing][1]);
      mat.needsUpdate = true;
      if (lf >= 1) { lunging = false; lungeT = 0; }
    } else {
      animT += dt;
      const f = Math.floor((animT / IDLE.ms) * IDLE.frames) % IDLE.frames;
      mat.map = texture(FACE[facing][0], f, FACE[facing][1]);
      mat.needsUpdate = true;
    }

    if (flashing) {
      flashT += dt;
      if (flashT < 0.1) {
        mat.color.setHex(0xffffff);
        if (flashT >= 0.1) { flashing = false; mat.color.setHex(0xffffff); }
      }
    }

    if (shaking) {
      shakeT += dt;
      const shakeS = 0.15;
      const sf = Math.min(shakeT / shakeS, 1);
      if (sf < 1) {
        const intensity = (1 - sf) * 0.05;
        mesh.position.x += Math.sin(shakeT * 30) * intensity;
      } else {
        shaking = false;
        shakeT = 0;
      }
    }
  }

  return {
    sync,
    lunge,
    hit,
    mesh,
    facing() { return facing; },
    facingBonusVs(def) { return facingBonus({ facing }, def); },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.customDepthMaterial.dispose();
      mat.dispose();
      texCache.forEach((t) => t.dispose());
      texCache.clear();
    },
  };
}