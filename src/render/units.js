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

export function unitView(unit, scene) {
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
  mesh.position.set(unit.x + 0.5, H / 2, unit.y + 0.5);
  scene.add(mesh);

  let facing = unit.facing ?? 'S';
  let animT = 0;
  let moving = false;
  let from = { x: mesh.position.x, z: mesh.position.z };
  let to = { x: mesh.position.x, z: mesh.position.z };

  function sync(b) {
    const u = unit;
    if (b && b.units) {
      const live = b.units.find((x) => x.id === u.id);
      if (live) Object.assign(u, live);
    }
    if (u.facing && FACE[u.facing]) facing = u.facing;
    if (u.pos) {
      const tx = u.pos.x + 0.5, tz = u.pos.y + 0.5;
      if (tx !== to.x || tz !== to.z) {
        const dx = tx - mesh.position.x, dz = tz - mesh.position.z;
        if (dx || dz) {
          facing = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 'E' : 'W') : (dz > 0 ? 'S' : 'N');
        }
        from = { x: mesh.position.x, z: mesh.position.z };
        to = { x: tx, z: tz };
        moving = true;
        animT = 0;
      }
    }
    if (moving) {
      animT += WALK.ms / 1000;
      const f = Math.min(animT / WALK.ms, 1);
      mesh.position.x = from.x + (to.x - from.x) * f;
      mesh.position.z = from.z + (to.z - from.z) * f;
      mesh.position.y = H / 2 + Math.sin(f * Math.PI) * 0.1; // body bob
      if (f >= 1) { moving = false; animT = 0; }
    } else {
      animT += IDLE.ms / 1000;
      const f = Math.floor(animT / (IDLE.ms / 1000)) % IDLE.frames;
      mat.map = texture(FACE[facing][0], f, FACE[facing][1]);
      mat.needsUpdate = true;
    }
  }

  return {
    sync,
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