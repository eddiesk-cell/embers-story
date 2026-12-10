import * as THREE from 'three';
import { getState } from '../core/state.js';
import { startBattle, battleUpdate, command } from '../battle/engine.js';
import { chooseAction } from '../battle/ai.js';
import { moveRange } from '../battle/grid.js';
import { buildTerrain } from '../render/terrain.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { createPostfx } from '../render/postfx.js';
import { unitView } from '../render/units.js';
import { attachVfx } from '../render/vfx.js';
import { on } from '../core/events.js';
import { createHud } from '../ui/hud.js';
import { createTurnBar } from '../ui/turnbar.js';
import { createBattleMenu } from '../ui/battlemenu.js';
import { bindInput, HIGHLIGHT, DIRS, makeCursor } from '../ui/input.js';

// part B: player commands

export function create(ctx) {
  const { THREE, renderer, params } = ctx;
  const n = Math.max(1, +params.get('battle') || 1);
  const mapId = 'b' + n;
  const seed = +(params.get('seed') || 1);
  const autoplay = params.get('autoplay') === '1';

  const b = startBattle(mapId, getState().party, { seed });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101828');
  buildTerrain(b.map, scene);
  const lights = lightRig(scene, mapId);

  // shortcut: battleCamera returns a mock camera for orbit logic; use a real
  // THREE.PerspectiveCamera for renderer.render / postfx (RenderPass needs isCamera).
  const cam = battleCamera(scene);
  const realCam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);

  const postfx = createPostfx(renderer, scene, realCam);
  postfx.setMap(mapId);

  const views = new Map();
  const vfxUnits = new Map();
  for (const u of b.units) {
    views.set(u.id, unitView(u, scene, b.map.heights));
    vfxUnits.set(u.id, { pos: { x: u.x, y: u.y } });
  }
  const vfx = attachVfx(scene, { units: vfxUnits });

  const mid = b.map.size ? (b.map.size[0] - 1) / 2 : 0;
  cam.frame({ x: mid, y: 0, z: mid });

  // shortcut: hud and turnbar both clear their layer wholesale, so each gets its
  // own sublayer; upgrade to a shared layer when it supports coexistence.
  const layer = (z) => {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
    return d;
  };
  const hudLayer = layer(1), barLayer = layer(2), menuLayer = layer(3);
  ctx.ui.append(hudLayer, barLayer, menuLayer);
  const hud = createHud(hudLayer);
  const turnBar = createTurnBar(barLayer);
  const menu = createBattleMenu(menuLayer);
  const input = bindInput(ctx.canvas);

  // player-side cursor + move/attack highlights, rebuilt each command
  const cursorMat = new THREE.SpriteMaterial({ map: makeCursor(), depthTest: false });
  const cursorSprite = new THREE.Sprite(cursorMat);
  cursorSprite.scale.set(0.5, 0.5, 0.5);
  cursorSprite.visible = false;
  cursorSprite.renderOrder = 10;
  scene.add(cursorSprite);
  const hlGroup = new THREE.Group();
  scene.add(hlGroup);

  let menuState = null; // { mode: 'main'|'move'|'target'|'wait', pending, cells, targets }
  let menuPromise = null, menuOpenFor = null, refuseMsg = '', refuseT = 0;

  const tileTop = (x, y) => (b.map.heights ? b.map.heights[y]?.[x] ?? 0 : 0);

  function clearHighlights() {
    for (const m of hlGroup.children) { m.geometry.dispose(); m.material.dispose(); }
    hlGroup.clear();
    cursorSprite.visible = false;
  }

  function tileMesh(x, y, colour, opacity) {
    const h = tileTop(x, y);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.9),
      new THREE.MeshBasicMaterial({ colour, transparent: true, opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x + 0.5, h + 0.02, y + 0.5);
    hlGroup.add(m);
  }

  function showHighlights() {
    clearHighlights();
    if (!menuState || !b.active) return;
    const u = b.active;
    if (menuState.mode === 'move') {
      for (const t of menuState.cells) tileMesh(t.x, t.y, HIGHLIGHT.move, 0.35);
      cursorSprite.position.set(u.x + 0.5, tileTop(u.x, u.y) + 0.5, u.y + 0.5);
      cursorSprite.visible = true;
    } else if (menuState.mode === 'target') {
      for (const t of menuState.targets) tileMesh(t.x, t.y, HIGHLIGHT.attack, 0.5);
      const t = menuState.targets[menuState.cursor];
      if (t) {
        cursorSprite.position.set(t.x + 0.5, tileTop(t.x, t.y) + 0.5, t.y + 0.5);
        cursorSprite.visible = true;
      }
    }
  }

  function openMenu(u) {
    menuOpenFor = u.id;
    menuState = { mode: 'main', pending: null, cells: [], targets: [], cursor: 0 };
    menuPromise = menu.show(b, u);
    input.setMode('cursor');
    showHighlights();
  }

  // Enter/move act on the overlay (move tiles, targets) without the list menu.
  function overlayConfirm() {
    const u = b.active;
    if (!u) return;
    if (menuState.mode === 'move') {
      const r = command(b, { kind: 'move', to: { x: u.x, y: u.y } });
      if (!r.ok) { refuseMsg = r.reason; refuseT = 1; return; }
      menuState.mode = 'main';
      clearHighlights();
      input.setMode('cursor');
      openMenu(u); // re-open main menu for the act
      return;
    }
    if (menuState.mode === 'target') {
      const t = menuState.targets[menuState.cursor];
      if (!t) return;
      const r = command(b, { ...menuState.pending, target: t });
      if (!r.ok) { refuseMsg = r.reason; refuseT = 1; return; }
    }
  }

  function moveCursorTo(x, y) {
    const u = b.active;
    if (!u) return;
    if (menuState.mode === 'move') {
      // walk the cursor over reachable cells only
      let best = null, bd = Infinity;
      for (const t of menuState.cells) {
        const d = Math.abs(t.x - x) + Math.abs(t.y - y);
        if (d < bd) { bd = d; best = t; }
      }
      if (best) { u._cx = best.x; u._cy = best.y; showHighlights(); }
    } else if (menuState.mode === 'target') {
      menuState.cursor = (menuState.cursor + 1) % Math.max(1, menuState.targets.length);
      showHighlights();
    }
  }

  const beats = [];
  const BEAT = 0.45;
  const offs = [
    on('unit:moved', () => beats.push(BEAT)),
    on('unit:damaged', () => beats.push(BEAT)),
    on('ability:cast', () => beats.push(BEAT)),
    on('unit:ko', () => beats.push(BEAT)),
  ];

  window.__ember = window.__ember || {};
  window.__ember.battle = { turn: b.turnCount, result: b.phase, map: mapId };

  function handleMenuAction(a) {
    if (a.kind === 'move') {
      const r = command(b, a);
      if (!r.ok) { refuseMsg = r.reason; refuseT = 1; openMenu(b.active); return; }
      menuState.mode = 'main';
      clearHighlights();
      openMenu(b.active);
      return;
    }
    if (a.kind === 'wait') {
      command(b, a);
      menuState = null;
      clearHighlights();
      return;
    }
    // attack / ability / item -> pick target on the board
    menuState.mode = 'target';
    menuState.pending = a;
    menuState.cursor = 0;
    const living = b.units.filter((u) => u !== b.active && u.hp > 0);
    const foes = living.filter((u) => (u.team || u.side) !== 'player');
    const allies = living.filter((u) => (u.team || u.side) === 'player');
    const rng = a.kind === 'attack'
      ? { min: b.active.rngMin ?? 1, max: b.active.rngMax ?? 1 }
      : { min: a.ability?.rngMin ?? 0, max: a.ability?.rngMax ?? 99 };
    menuState.targets = [...(a.kind === 'ability' && a.ability?.target === 'ally' ? allies : foes),
      ...(a.kind === 'ability' && a.ability?.target === 'ally' ? foes : allies)]
      .filter((u) => {
        const d = Math.abs(u.x - b.active.x) + Math.abs(u.y - b.active.y);
        return d >= rng.min && d <= rng.max;
      });
    showHighlights();
  }

  input.on('move', (e) => {
    if (!menuState || !b.waiting || autoplay) return;
    if (e.facing) {
      if (menuState.mode === 'main') menuState.mode = 'wait';
      menuState.facingIdx = DIRS.indexOf(e.facing);
      return;
    }
    if (e.tile) moveCursorTo(e.tile.x, e.tile.y);
  });
  input.on('confirm', () => {
    if (!menuState || !b.waiting || autoplay) return;
    if (menuState.mode === 'target') overlayConfirm();
    else if (menuState.mode === 'wait') {
      const r = command(b, { kind: 'wait', facing: DIRS[menuState.facingIdx ?? 2] });
      if (r.ok) { menuState = null; clearHighlights(); }
    }
  });
  input.on('cancel', () => {
    if (!menuState || !b.waiting || autoplay) return;
    if (menuState.mode === 'target') { menuState.mode = 'main'; clearHighlights(); openMenu(b.active); }
    else if (menuState.mode === 'move' || menuState.mode === 'wait') { menuState.mode = 'main'; clearHighlights(); openMenu(b.active); }
  });

  // main-menu choice happens through the DOM menu keys (arrow keys / Enter / Escape)
  const menuKeys = (e) => {
    if (!menuState || menuState.mode !== 'main' || !b.waiting || autoplay) return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') menu.key('up');
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') menu.key('down');
    else if (e.key === 'Enter' || e.key === ' ') {
      const idx = menuState.mainCursor ?? 0;
      const pick = ['Move', 'Act', 'Wait', 'Status'][idx];
      if (pick === 'Move' && !b.active.turn?.moved) {
        const cells = moveRange(b.grid, { ...b.active, pos: { x: b.active.x, y: b.active.y }, team: b.active.team });
        menuState.cells = cells;
        menuState.mode = 'move';
        menuState.cx = b.active.x; menuState.cy = b.active.y;
        showHighlights();
      } else if (pick === 'Wait') {
        menuState.mode = 'wait'; menuState.facingIdx = 2;
        clearHighlights();
      } else menu.key('confirm');
    } else if (e.key === 'Escape') menu.key('cancel');
  };
  input.on('key', menuKeys);

  // arrow keys move the tile cursor in move mode; menu main list uses its own DOM canvas
  window.addEventListener('keydown', (e) => {
    if (!menuState || !b.waiting || autoplay) return;
    if (menuState.mode !== 'move') return;
    const u = b.active;
    const dx = e.key === 'ArrowRight' || e.key === 'd' ? 1 : e.key === 'ArrowLeft' || e.key === 'a' ? -1 : 0;
    const dy = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    const nx = (menuState.cx ?? u.x) + dx, ny = (menuState.cy ?? u.y) + dy;
    if (menuState.cells.some((t) => t.x === nx && t.y === ny)) { menuState.cx = nx; menuState.cy = ny; showHighlights(); }
  });

  if (menuPromise) menuPromise.then((a) => { if (a) handleMenuAction(a); });

  let lastMenuFor = null;
  return {
    scene,
    camera: realCam,
    update(dt) {
      hud.update(b);
      turnBar.update(b.units);
      if (refuseT > 0) {
        refuseT -= dt;
        hud.update(b); // HUD redraws each frame; overlay the refusal over it
        ctx.ui.dataset.refuse = refuseMsg;
      } else if (ctx.ui.dataset.refuse) delete ctx.ui.dataset.refuse;

      if (beats.length) {
        beats[0] -= dt;
        if (beats[0] <= 0) beats.shift();
      } else if (b.phase === 'playing') {
        if (b.waiting && autoplay) {
          const a = chooseAction(b, b.active);
          if (!command(b, a).ok) command(b, { kind: 'wait', facing: 'S' });
        } else if (!b.waiting) {
          battleUpdate(b, dt);
        }
      }

      // open the player menu when a player unit becomes active
      if (!autoplay && b.waiting && b.active && (b.active.team || b.active.side) === 'player' && menuOpenFor !== b.active.id) {
        clearHighlights();
        openMenu(b.active);
        menuPromise = menu.show(b, b.active);
        menuPromise.then((a) => { if (a && b.waiting && b.active) handleMenuAction(a); });
      }

      for (const u of b.units) {
        const v = views.get(u.id);
        if (v) v.sync(b, dt);
      }
      vfx.update(dt);
      lights.update(dt);
      cam.update(dt);

      // camera follows the active unit
      const focus = b.active || b.units.find((u) => u.hp > 0);
      if (focus) {
        cam.frame({ x: focus.x, y: 0, z: focus.y });
        postfx.setFocus(new THREE.Vector3(focus.x, 1, focus.y));
        const p = cam.camera.position;
        realCam.position.set(p.x, p.y, p.z);
        realCam.lookAt(focus.x, 0, focus.y);
      } else {
        const p = cam.camera.position;
        realCam.position.set(p.x, p.y, p.z);
        realCam.lookAt(mid, 0, mid);
      }
      postfx.render(dt);
      window.__ember.battle = { turn: b.turnCount, result: b.phase, map: mapId };
      window.__ember.ready = true;
    },
    dispose() {
      offs.forEach(fn => fn());
      input.dispose();
      menu.dispose();
      hud.dispose();
      turnBar.dispose();
      [hudLayer, barLayer, menuLayer].forEach((l) => l.remove());
      clearHighlights();
      cursorMat.dispose();
      vfx.dispose();
      lights.dispose();
      cam.dispose();
      for (const v of views.values()) v.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => { m.dispose(); if (m.map) m.map.dispose(); });
        }
      });
    },
  };
}

// part C: tutorial, dialogue, results