// Keyboard and mouse; tile picking and battle cursor (ARCHITECTURE.md src/ui/input.js, ART §9)

import * as THREE from 'three';

// ART §9 tile highlight colours.
export const HIGHLIGHT = {
  move: 0x4aa8ff, attack: 0xff4a3a, aoe: 0xffb02e, heal: 0x5cb49a, path: 0xffffff,
};

// GDD §2: facing is N, E, S or W. Arrow keys map to those while setting facing.
export const DIRS = ['N', 'E', 'S', 'W'];
const ARROW_DIR = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
const KEY_DIR = { w: 0, a: 3, s: 2, d: 1, ArrowUp: 0, ArrowLeft: 3, ArrowDown: 2, ArrowRight: 1 };

// ART §9 line 363: 16x16 arrow, paper fill, ink outline, 1 px gold-light tip.
export function makeCursor() {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  g.fillStyle = '#efe6d8';
  g.beginPath(); g.moveTo(3, 2); g.lineTo(13, 8); g.lineTo(3, 14); g.closePath(); g.fill();
  g.strokeStyle = '#241c2c'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#f0d070'; g.fillRect(12, 7, 2, 2);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

// Screen px -> tile. Picks the tile mesh under the pointer; falls back to the ground
// plane so picking still works over empty space. Returns {x, y, h} or null.
// If getUnits is provided, unit figures are hit-tested: pointing at a standing
// unit returns the tile it stands on. The first (closest) hit wins, so a unit in
// front blocks one behind. Fallen units (hp <= 0) are skipped.
export function tileAt(x, y, { getScene, getCamera, getUnits, height = 0 } = {}) {
  const scene = getScene?.();
  const cam = getCamera?.();
  if (!scene || !cam) return null;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(
    (x / window.innerWidth) * 2 - 1,
    -(y / window.innerHeight) * 2 + 1,
  ), cam);
  const units = getUnits?.() ?? null;
  for (const hit of ray.intersectObjects(scene.children, true)) {
    if (units) {
      let obj = hit.object;
      while (obj) {
        if (obj.userData.unitId) {
          const u = units.find((x) => x.id === obj.userData.unitId);
          if (u && u.hp > 0) {
            const dist = Math.sqrt((hit.point.x - (u.x + 0.5)) ** 2 + (hit.point.z - (u.y + 0.5)) ** 2);
            if (dist < 0.6) return { x: u.x | 0, y: u.y | 0 };
          }
          break;
        }
        obj = obj.parent;
      }
    }
    const t = hit.object.userData.tile;
    if (t) return t;
  }
  if (Math.abs(ray.ray.direction.y) < 1e-6) return null;
  const t = (height - ray.ray.origin.y) / ray.ray.direction.y;
  if (t < 0) return null;
  const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  return { x: Math.round(p.x), y: Math.round(p.z), h: height };
}

export function bindInput(canvas, opts = {}) {
  const keys = Object.create(null);
  const pressed = new Set();
  const listeners = { key: [], click: [], move: [], wheel: [], confirm: [], cancel: [], rotate: [], zoom: [] };
  const cursor = { x: 0, y: 0, visible: false };
  let mode = 'cursor';
  let grid = opts.grid || null;

  const fire = (type, ev) => { for (const fn of listeners[type]) fn(ev); };
  const pick = (e) => opts.tileAt?.(e.clientX, e.clientY) || null;

  function moveCursor(dx, dy) {
    const w = grid ? grid.w : Infinity;
    const h = grid ? grid.h : Infinity;
    const x = Math.min(Math.max(cursor.x + dx, 0), w - 1);
    const y = Math.min(Math.max(cursor.y + dy, 0), h - 1);
    cursor.x = x; cursor.y = y; cursor.visible = true;
    fire('move', { x: 0, y: 0, tile: { x, y } });
  }

  function onKeyDown(e) {
    if (!keys[e.key]) pressed.add(e.key);
    keys[e.key] = true;
    fire('key', e);
    if (e.key === ' ' || e.key === 'Tab' || e.key.startsWith('Arrow')) e.preventDefault();

    if (e.key === 'Enter' || e.key === ' ') fire('confirm', e);
    else if (e.key === 'Escape' || e.key === 'Backspace') fire('cancel', e);
    else if (e.key === 'q' || e.key === 'Q') fire('rotate', { dir: -1 });
    else if (e.key === 'e' || e.key === 'E') fire('rotate', { dir: 1 });
    else if (mode === 'facing') {
      const d = KEY_DIR[e.key];
      if (d !== undefined) fire('move', { facing: DIRS[d] });
    } else {
      const d = KEY_DIR[e.key];
      if (d === 0) moveCursor(0, -1);
      else if (d === 1) moveCursor(1, 0);
      else if (d === 2) moveCursor(0, 1);
      else if (d === 3) moveCursor(-1, 0);
    }
  }
  function onKeyUp(e) { keys[e.key] = false; }
  function onClick(e) { fire('click', { x: e.clientX, y: e.clientY, tile: pick(e), button: e.button }); }
  function onMouseMove(e) {
    const t = pick(e);
    if (t) { cursor.x = t.x; cursor.y = t.y; cursor.visible = true; } else cursor.visible = false;
    fire('move', { x: e.clientX, y: e.clientY, tile: t });
  }
  const onBlur = () => { for (const k in keys) keys[k] = false; };
  const onWheelZoom = (e) => { e.preventDefault(); fire('zoom', { dir: e.deltaY < 0 ? 1 : -1 }); };

  canvas.tabIndex = 0;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('wheel', onWheelZoom, { passive: false });

  return {
    keys,
    cursor,
    setMode(m) { mode = m; },
    down: (k) => !!keys[k],
    // one-shot: true once per press
    took(k) { if (pressed.delete(k)) return true; return false; },
    // GDD §2 facing while setting it: null unless an arrow is held
    facing() {
      for (const k in ARROW_DIR) if (keys[k]) return DIRS[ARROW_DIR[k]];
      return null;
    },
    on(type, fn) { listeners[type].push(fn); return () => { listeners[type].splice(listeners[type].indexOf(fn), 1); }; },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('wheel', onWheelZoom);
    },
  };
}