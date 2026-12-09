// Keyboard and mouse; tile picking and battle cursor (ARCHITECTURE.md src/ui/input.js, ART §9)

import * as THREE from 'three';

// ART §9 tile highlight colours.
export const HIGHLIGHT = {
  move: 0x4aa8ff, attack: 0xff4a3a, aoe: 0xffb02e, heal: 0x5cb49a, path: 0xffffff,
};

// GDD §2: facing is N, E, S or W. Arrow keys map to those while setting facing.
export const DIRS = ['N', 'E', 'S', 'W'];
const ARROW_DIR = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };

// Screen px -> tile. Picks the tile mesh under the pointer; falls back to the ground
// plane so picking still works over empty space. Returns {x, y, h} or null.
export function tileAt(x, y, { getScene, getCamera, height = 0 } = {}) {
  const scene = getScene?.();
  const cam = getCamera?.();
  if (!scene || !cam) return null;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(
    (x / window.innerWidth) * 2 - 1,
    -(y / window.innerHeight) * 2 + 1,
  ), cam);
  for (const hit of ray.intersectObjects(scene.children, true)) {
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
  const listeners = { key: [], click: [], move: [], wheel: [] };
  const cursor = { x: 0, y: 0, visible: false };

  const fire = (type, ev) => { for (const fn of listeners[type]) fn(ev); };
  const pick = (e) => opts.tileAt?.(e.clientX, e.clientY) || null;

  function onKeyDown(e) {
    if (!keys[e.key]) pressed.add(e.key);
    keys[e.key] = true;
    fire('key', e);
    if (e.key === ' ' || e.key === 'Tab' || e.key.startsWith('Arrow')) e.preventDefault();
  }
  function onKeyUp(e) { keys[e.key] = false; }
  function onClick(e) { fire('click', { x: e.clientX, y: e.clientY, tile: pick(e), button: e.button }); }
  function onMouseMove(e) {
    const t = pick(e);
    if (t) { cursor.x = t.x; cursor.y = t.y; cursor.visible = true; } else cursor.visible = false;
    fire('move', { x: e.clientX, y: e.clientY, tile: t });
  }
  const onBlur = () => { for (const k in keys) keys[k] = false; };
  const onWheel = (e) => fire('wheel', e);

  canvas.tabIndex = 0;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('wheel', onWheel, { passive: true });

  return {
    keys,
    cursor,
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
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}