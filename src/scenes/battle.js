import * as THREE from 'three';
import { getState } from '../core/state.js';
import { startBattle, battleUpdate, command } from '../battle/engine.js';
import { maxHp, maxMp } from '../core/progression.js';
import { chooseAction } from '../battle/ai.js';
import { moveRange } from '../battle/grid.js';
import { buildTerrain } from '../render/terrain.js';
import { buildScenery } from '../render/scenery.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { createPostfx } from '../render/postfx.js';
import { unitView } from '../render/units.js';
import { attachVfx } from '../render/vfx.js';
import { on, emit } from '../core/events.js';
import { createHud } from '../ui/hud.js';
import { createTurnBar } from '../ui/turnbar.js';
import { createBattleMenu } from '../ui/battlemenu.js';
import { bindInput, HIGHLIGHT, DIRS, makeCursor, tileAt } from '../ui/input.js';
import { playDialogue } from '../ui/dialogbox.js';
import { showResults } from '../ui/results.js';
import { createTutorial } from '../ui/tutorial.js';
import { battleDialogue } from '../data/story/index.js';
import { playTrack } from '../audio/tracks/index.js';
import { sfx } from '../audio/sfx.js';
import { nextScene } from '../core/flow.js';
import { save } from '../core/save.js';

// part C: dialogue, tutorial, music, sfx, end-of-battle flow

export function create(ctx) {
  const { THREE, renderer, params } = ctx;
  const n = Math.max(1, +params.get('battle') || 1);
  const mapId = 'b' + n;
  const battleId = 'B' + n;
  const seed = +(params.get('seed') || 1);
  const autoplay = params.get('autoplay') === '1';

  const b = startBattle(mapId, getState().party, { seed });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ffb46e');
  buildTerrain(b.map, scene);
  buildScenery(b.map, scene);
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
  const vfx = attachVfx(scene, { units: vfxUnits, heights: b.map.heights });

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
  const dialogLayer = layer(4), tutorialLayer = layer(5);
  ctx.ui.append(hudLayer, barLayer, menuLayer, dialogLayer, tutorialLayer);
  const hud = createHud(hudLayer);
  const turnBar = createTurnBar(barLayer);
  const menu = createBattleMenu(menuLayer);
  const input = bindInput(ctx.canvas, { tileAt: (x, y) => tileAt(x, y, { getScene: () => scene, getCamera: () => realCam, getUnits: () => b.units }) });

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

  let menuPromise = null, menuOpenFor = null, refuseMsg = '', refuseT = 0, refuseEl = null;

  const tileTop = (x, y) => (b.map.heights ? b.map.heights[y]?.[x] ?? 0 : 0);

  // p8-pillars: 3D torches and columns on specific tiles.
  const TILE_PROPS = {
    b4: { torch: [[3, 2, 2.99, 2.5], [11, 2, 11.5, 1.99], [3, 12, 2.99, 12.5], [11, 12, 12.01, 12.5]], pillar: [] },
    b5: { torch: [], pillar: [[4, 4], [11, 4], [4, 8], [11, 8], [6, 10], [9, 10]] },
  };
  const tileProps = TILE_PROPS[mapId] || { torch: [], pillar: [] };
  const torchTiles = new Set(tileProps.torch.map(([x, z]) => `${x},${z}`));
  const pillarTiles = new Set(tileProps.pillar.map(([x, z]) => `${x},${z}`));

  // Shrink terrain blocks on pillar tiles so they don't read as square blocks.
  scene.traverse((o) => {
    if (o.userData?.tile && o.geometry?.attributes?.position) {
      const key = `${o.userData.tile.x},${o.userData.tile.y}`;
      if (pillarTiles.has(key)) {
        const cx = o.userData.tile.x + 0.5, cz = o.userData.tile.y + 0.5;
        const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          pos.setX(i, cx + (pos.getX(i) - cx) * 0.9);
          pos.setZ(i, cz + (pos.getZ(i) - cz) * 0.9);
        }
        pos.needsUpdate = true;
        o.geometry.computeBoundingSphere();
      }
    }
  });

  for (const [tx, tz, px, pz] of tileProps.torch) {
    const group = new THREE.Group();
    group.userData.prop = 'torch';
    const poleMat = new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.9 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), poleMat);
    pole.position.y = 0.4;
    group.add(pole);
    const bracketMat = new THREE.MeshStandardMaterial({ color: '#2a2020', roughness: 0.7 });
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.08), bracketMat);
    bracket.position.y = 0.8;
    group.add(bracket);
    const flameMat = new THREE.MeshStandardMaterial({
      color: '#ff6600',
      emissive: '#ff6600',
      emissiveIntensity: 1.0,
      roughness: 0.3,
    });
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), flameMat);
    flame.position.y = 0.95;
    group.add(flame);
    const h = tileTop(tx, tz);
    group.position.set(px, h, pz);
    scene.add(group);
  }
  for (const [tx, tz] of tileProps.pillar) {
    const group = new THREE.Group();
    group.userData.prop = 'pillar';
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#8a7a6a', roughness: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.2, 16), stoneMat);
    base.position.y = 0.1;
    group.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 16), stoneMat);
    shaft.position.y = 0.8;
    group.add(shaft);
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.2, 16), stoneMat);
    capital.position.y = 1.5;
    group.add(capital);
    const h = tileTop(tx, tz);
    group.position.set(tx + 0.5, h, tz + 0.5);
    scene.add(group);
  }

  function clearHighlights() {
    for (const m of hlGroup.children) { m.geometry.dispose(); m.material.dispose(); }
    hlGroup.clear();
    cursorSprite.visible = false;
  }

  function tileMesh(x, y, color, opacity) {
    const h = tileTop(x, y);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.9),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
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
      cursorSprite.position.set((menuState.cx ?? u.x) + 0.5, tileTop(menuState.cx ?? u.x, menuState.cy ?? u.y) + 0.5, (menuState.cy ?? u.y) + 0.5);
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
    if (dialogueDispose) return;
    menuState = { mode: 'main', pending: null, cells: [], targets: [], cursor: 0 };
    menuOpenFor = u.id;
    if (tutorialInstance) tutorialInstance.check('T1');
    menuPromise = menu.show(b, u).then((a) => {
      menuPromise = null;
      if (a && b.waiting && b.active) handleMenuAction(a);
    });
    showHighlights();
  }

  function moveCursorTo(x, y) {
    menuState.cx = x; menuState.cy = y;
    showHighlights();
  }

  function startMove() {
    menuState.cells = moveRange(b.grid, { ...b.active, pos: { x: b.active.x, y: b.active.y }, team: b.active.team }, env());
    menuState.mode = 'move';
    menuState.cx = b.active.x;
    menuState.cy = b.active.y;
    showHighlights();
  }

  const beats = [];
  const BEAT = 0.45;
  const offs = [
    on('unit:moved', () => beats.push(BEAT)),
    on('unit:damaged', () => beats.push(BEAT)),
    on('ability:cast', () => beats.push(BEAT)),
    on('unit:ko', () => beats.push(BEAT)),
  on('turn:unit', () => { menuState = null; menuOpenFor = null; }),
  ];


  window.__ember = window.__ember || {};
  window.__ember.battle = { turn: b.turnCount, result: b.phase, map: mapId };

  function handleMenuAction(a) {
    if (a.kind === 'move') {
      startMove();
      return;
    }
    if (a.kind === 'wait') {
      const r = command(b, { kind: 'wait', facing: a.facing });
      if (r.ok) {
        menuState = null; menuOpenFor = null;
        clearHighlights();
        if (tutorialInstance) tutorialInstance.check('T8');
      }
      return;
    }
    // attack / ability / item -> pick target on the board
    menuState.mode = 'target';
    menuState.pending = a;
    menuState.cursor = 0;
    const living = b.units.filter((u) => u.hp > 0);
    const foes = living.filter((u) => u !== b.active && (u.team || u.side) !== 'player');
    const allies = living.filter((u) => u !== b.active && (u.team || u.side) === 'player');
    if (a.kind === 'item') {
      // GDD §7: items heal/buff allies only — the user's own tile, never an enemy.
      const self = { x: b.active.x, y: b.active.y };
      const min = a.item.rngMin ?? 1, max = a.item.rngMax ?? 6;
      const ok = (u) => {
        const d = Math.abs(u.x - self.x) + Math.abs(u.y - self.y);
        if (u === b.active) return d <= max; // own tile is always in range (dist 0 < min)
        if (d > max || d < min) return false;
        if (u.hp <= 0) return !!a.item.reviveHpPct;
        return true;
      };
      const pool = a.item.reviveHpPct ? b.units.filter((u) => (u.team || u.side) === 'player') : allies;
      menuState.targets = [b.active, ...pool].filter(ok);
    } else {
      const rng = a.kind === 'attack'
        ? { min: b.active.rngMin ?? 1, max: b.active.rngMax ?? 1 }
        : { min: a.ability?.rngMin ?? 0, max: a.ability?.rngMax ?? 99 };
      const candidates = a.kind === 'attack'
        ? foes
        : [...(a.kind === 'ability' && a.ability?.target === 'ally' ? allies : foes),
           ...(a.kind === 'ability' && a.ability?.target === 'ally' ? foes : allies)];
      menuState.targets = candidates.filter((u) => {
        const d = Math.abs(u.x - b.active.x) + Math.abs(u.y - b.active.y);
        return d >= rng.min && d <= rng.max;
      });
    }
    if (!menuState.targets.length) { refuseMsg = 'No target in range'; refuseT = 1; }
    showHighlights();
  }

  // Enter on the overlay: walk the unit one step (move) or confirm the target.
  function overlayConfirm() {
    const u = b.active;
    if (!u) return;
    if (menuState.mode === 'target') {
      const t = menuState.targets[menuState.cursor];
      if (!t) return;
      const r = command(b, { ...menuState.pending, target: t });
      if (!r.ok) { refuseMsg = r.reason; refuseT = 1; return; }
      menuState = null;
      clearHighlights();
    }
  }

  function env() {
    return { ...b, units: b.units.map((u) => ({ ...u, pos: { x: u.x, y: u.y } })) };
  }

  // single key listener: route to menu when main menu is open, otherwise handle tile/target picking
  input.on('key', (e) => {
    if (!b.waiting || autoplay || !menuState) return;
    if (dialogueDispose) return;
    if (menuState.mode === 'main') {
      menu.key(e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' ? 'up'
        : e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' ? 'down'
        : e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ? 'left'
        : e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' ? 'right'
        : e.key === 'Enter' || e.key === ' ' ? 'confirm'
        : e.key === 'Escape' ? 'cancel' : null);
    } else if (menuState.mode === 'move') {
      const u = b.active;
      const dx = e.key === 'ArrowRight' || e.key === 'd' ? 1 : e.key === 'ArrowLeft' || e.key === 'a' ? -1 : 0;
      const dy = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : 0;
      if (dx || dy) {
        e.preventDefault();
        const nx = (menuState.cx ?? u.x) + dx, ny = (menuState.cy ?? u.y) + dy;
        if (menuState.cells.some((t) => t.x === nx && t.y === ny)) { menuState.cx = nx; menuState.cy = ny; showHighlights(); }
      } else if (e.key === 'Enter' || e.key === ' ') {
        const r = command(b, { kind: 'move', to: { x: menuState.cx ?? u.x, y: menuState.cy ?? u.y } });
        if (r.ok) { menuState.mode = 'main'; menuState.cells = []; clearHighlights(); openMenu(b.active); }
        else { refuseMsg = r.reason; refuseT = 1; }
      } else if (e.key === 'Escape') { menuState.mode = 'main'; clearHighlights(); openMenu(b.active); }
    } else if (menuState.mode === 'target') {
      const targets = menuState.targets || [];
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 's') {
        menuState.cursor = (menuState.cursor + 1) % targets.length;
        showHighlights();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'w') {
        menuState.cursor = (menuState.cursor - 1 + targets.length) % targets.length;
        showHighlights();
      } else if (e.key === 'Enter' || e.key === ' ') {
        overlayConfirm();
      } else if (e.key === 'Escape') { menuState.mode = 'main'; clearHighlights(); openMenu(b.active); }
    }
  });

  // mouse: move over highlighted tile updates cursor, click confirms, right-click backs
  input.on('move', (e) => {
    if (!b.waiting || !menuState || menuState.mode === 'main') return;
    if (dialogueDispose) return;
    const t = e.tile;
    if (!t) return;

    if (menuState.mode === 'move') {
      if (menuState.cells.some((c) => c.x === t.x && c.y === t.y)) {
        menuState.cx = t.x;
        menuState.cy = t.y;
        showHighlights();
      }
    } else if (menuState.mode === 'target') {
      const targets = menuState.targets || [];
      const idx = targets.findIndex((u) => u.x === t.x && u.y === t.y);
      if (idx !== -1) {
        menuState.cursor = idx;
        showHighlights();
      }
    }
  });

  input.on('click', (e) => {
    if (!b.waiting || !menuState || menuState.mode === 'main') return;
    if (dialogueDispose) return;
    if (e.button === 2) {
      if (menuState.mode === 'move' || menuState.mode === 'target') {
        menuState.mode = 'main';
        clearHighlights();
        openMenu(b.active);
      }
      return;
    }
    if (e.button === 0 && e.tile) {
      if (menuState.mode === 'move') {
        if (menuState.cells.some((c) => c.x === e.tile.x && c.y === e.tile.y)) {
          const r = command(b, { kind: 'move', to: { x: e.tile.x, y: e.tile.y } });
          if (r.ok) { menuState.mode = 'main'; menuState.cells = []; clearHighlights(); openMenu(b.active); }
          else { refuseMsg = r.reason; refuseT = 1; }
        }
      } else if (menuState.mode === 'target') {
        const targets = menuState.targets || [];
        const idx = targets.findIndex((u) => u.x === e.tile.x && u.y === e.tile.y);
        if (idx !== -1) {
          menuState.cursor = idx;
          showHighlights();
          overlayConfirm();
        }
      }
    }
  });

  if (menuPromise) menuPromise.then((a) => { if (a) handleMenuAction(a); });

  // part C: pre-battle dialogue, tutorial, music, end-of-battle flow
  let battleEnded = false;
  let dialogueDispose = null;
  let tutorialInstance = null;

  async function runPreDialogue() {
    if (autoplay) return;
    const lines = battleDialogue(battleId).pre;
    if (!lines || !lines.length) return;
    const dlg = playDialogue(scene, dialogLayer, () => {});
    dialogueDispose = dlg.dispose;
    await dlg.play(lines);
    dlg.dispose();
    dialogueDispose = null;
  }

  function backHit(att, def) {
    if (!att || !def || !att.facing || !def.facing) return false;
    const dx = att.x - def.x, dy = att.y - def.y;
    const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N');
    return { N: 'S', S: 'N', E: 'W', W: 'E' }[def.facing] === dir;
  }

  async function runTutorial() {
    if (autoplay || n !== 1 || getState().flags.tutorialDone) return;
    const tut = createTutorial(ctx.ui);
    tutorialInstance = tut;
    tut.run();
    if (b.active && (b.active.team || b.active.side) === 'player') tut.check('T1');
    on('unit:moved', (e) => {
      const u = b.units.find((x) => x.id === e.unitId);
      if (!u || (u.team || u.side) !== 'player') return;
      tut.check('T2');
      if (tileTop(e.to.x, e.to.y) > tileTop(e.from.x, e.from.y)) tut.check('T3');
    });
    on('unit:damaged', (e) => {
      const u = b.units.find((x) => x.id === e.unitId);
      if (!u || (u.team || u.side) === 'player') return;
      tut.check('T4');
      const att = b.units.find((x) => x.id === e.source);
      if (att && (att.team || att.side) === 'player' && backHit(att, u)) tut.check('T5');
    });
    on('turn:unit', (e) => {
      const u = b.units.find((x) => x.id === e.unitId);
      if (u && (u.team || u.side) === 'player') tut.noteHeroTurn();
      tut.check('T6');
    });
    on('ability:cast', () => tut.check('T7'));
    on('unit:ko', () => { if (b.phase === 'victory') tut.check('T9'); });
  }

  function playEndMusic() {
    const victory = b.phase === 'victory';
    playTrack(victory ? 'VICTORY' : 'DEFEAT');
  }

  async function runEndDialogue() {
    if (autoplay) return;
    const lines = battleDialogue(battleId)[b.phase] || [];
    if (!lines || !lines.length) return;
    const dlg = playDialogue(scene, dialogLayer, () => {});
    dialogueDispose = dlg.dispose;
    await dlg.play(lines);
    dlg.dispose();
    dialogueDispose = null;
  }

  function copyUnitStats() {
    const state = getState();
    for (const u of b.units) {
      if (u.team !== 'player') continue;
      const member = state.party.find((m) => m.id === u.id);
      if (!member) continue;
      member.level = u.level ?? member.level;
      member.exp = u.exp ?? member.exp;
      member.hp = u.hp;
      // JP: battle unit stores job under lowercase key; party member uses same keys
      if (u.jp && member.jp) {
        for (const jobKey of Object.keys(member.jp)) {
          const gained = u.jp[jobKey] ?? 0;
          member.jp[jobKey] = Math.max(member.jp[jobKey] ?? 0, gained);
        }
      }
    }
  }

  async function endBattle() {
    if (battleEnded) return;
    battleEnded = true;

    if (tutorialInstance) { tutorialInstance.dispose(); tutorialInstance = null; }
    playEndMusic();
    if (dialogueDispose) {
      dialogueDispose();
      dialogueDispose = null;
    }
    menu.dispose();
    hud.dispose();
    turnBar.dispose();
    await runEndDialogue();

    if (autoplay) {
      window.__ember.battle.result = b.phase;
      return;
    }

    await showResults(b, ctx.ui);

    emit('battle:end', { battle: n, phase: b.phase });

    if (b.phase === 'victory') {
      const state = getState();
      state.flags['b' + n] = true;
      state.progress = state.progress || {};
      state.progress.battle = n;
      copyUnitStats();
      if (tutorialInstance) {
        tutorialInstance.dispose();
        tutorialInstance = null;
        state.flags.tutorialDone = true;
      }
      save(state);
      const next = nextScene(state);
      ctx.goto(next.name, next.params);
    } else {
      // defeat: two-choice panel
      const choice = await showDefeatChoice();
      if (choice === 'retry') ctx.goto('battle', { battle: n });
      else ctx.goto('title', {});
    }
  }

  function showDefeatChoice() {
    return new Promise((resolve) => {
      let cursor = 0;
      const panel = document.createElement('div');
      panel.style.cssText = `position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
        background:#1a1a2e;border:2px solid #d4af37;padding:24px;color:#d4af37;font-family:monospace;text-align:center;z-index:100;pointer-events:auto`;
      panel.innerHTML = `
        <div style="font-size:18px;margin-bottom:16px">DEFEAT</div>
        <div style="display:flex;gap:12px;justify-content:center">
          <button data-choice="retry" style="padding:8px 16px;background:#2a2a3e;border:1px solid #d4af37;color:#d4af37;cursor:pointer">Retry</button>
          <button data-choice="title" style="padding:8px 16px;background:#2a2a3e;border:1px solid #d4af37;color:#d4af37;cursor:pointer">Title</button>
        </div>`;
      ctx.ui.appendChild(panel);
      
      const buttons = panel.querySelectorAll('button');
      
      const highlight = (idx) => {
        cursor = idx;
        buttons.forEach((btn, i) => {
          btn.style.background = i === cursor ? '#3a3a4e' : '#2a2a3e';
        });
      };
      
      const select = (choice) => {
        panel.remove();
        resolve(choice);
      };
      
      panel.addEventListener('click', (e) => {
        const choice = e.target.dataset?.choice;
        if (choice) select(choice);
      });
      
      const keyHandler = (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          highlight(Math.max(0, cursor - 1));
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          highlight(Math.min(1, cursor + 1));
        } else if (e.key === 'Enter' || e.key === ' ') {
          select(buttons[cursor].dataset.choice);
        }
      };
      
      document.addEventListener('keydown', keyHandler);
      highlight(0);
      
      // cleanup on resolve
      const cleanup = () => document.removeEventListener('keydown', keyHandler);
      panel.addEventListener('click', cleanup);
    });
  }

  // start music and pre-dialogue
  playTrack(n === 5 ? 'BOSS' : 'BATTLE');
  runPreDialogue().then(() => {
    if (n === 1 && !autoplay && !getState().flags.tutorialDone) runTutorial();
  });

  // hook battle end
  on('unit:ko', () => {
    const alive = b.units.filter((u) => u.hp > 0);
    const players = alive.filter((u) => u.team === 'player');
    const enemies = alive.filter((u) => u.team !== 'player');
    if (enemies.length === 0) b.phase = 'victory';
    else if (players.length === 0) b.phase = 'defeat';
    if (b.phase !== 'playing') endBattle();
  });

  // sfx on battle events
  const sfxHandlers = [
    on('unit:damaged', (e) => {
      const target = views.get(e.unitId);
      const attacker = views.get(e.source);
      if (target && target.hit) target.hit();
      if (attacker && attacker.lunge) {
        const tu = b.units.find((u) => u.id === e.unitId);
        const au = b.units.find((u) => u.id === e.source);
        if (tu && au) {
          const dx = Math.sign(tu.x - au.x);
          const dz = Math.sign(tu.y - au.y);
          attacker.lunge(dx, dz);
        }
      }
      sfx('Sword hit');
    }),
    on('unit:ko', () => sfx('KO')),
    on('ability:cast', () => sfx('Fire')),
    on('unit:healed', () => sfx('Heal')),
  ];

  let lastMenuFor = null;
  return {
    scene,
    camera: realCam,
    postfx,
    update(dt) {
      hud.update(b);
      turnBar.update(b.units);
      if (refuseT > 0) {
        refuseT -= dt;
        hud.update(b); // HUD redraws each frame; overlay the refusal over it
        ctx.ui.dataset.refuse = refuseMsg;
        if (!refuseEl) {
          refuseEl = document.createElement('div');
          refuseEl.style.cssText = 'position:absolute;left:50%;top:20%;transform:translateX(-50%);font:16px monospace;color:#efe6d8;background:#241c2c;padding:6px 12px;z-index:9';
          ctx.ui.appendChild(refuseEl);
        }
        refuseEl.textContent = refuseMsg;
      } else if (refuseEl) { refuseEl.remove(); refuseEl = null; }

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

      // open the player menu when a player unit becomes active (not during dialogue)
      if (!dialogueDispose && !autoplay && b.waiting && b.active && (b.active.team || b.active.side) === 'player' && menuOpenFor !== b.active.id) {
        clearHighlights();
        openMenu(b.active);
      }

      for (const u of b.units) {
        const v = views.get(u.id);
        if (v) v.sync(b, dt);
        const vu = vfxUnits.get(u.id);
        if (vu) { vu.pos.x = u.x; vu.pos.y = u.y; }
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
      sfxHandlers.forEach(fn => fn());
      input.dispose();
      menu.dispose();
      hud.dispose();
      turnBar.dispose();
      if (dialogueDispose) { dialogueDispose(); dialogueDispose = null; }
      if (tutorialInstance) { tutorialInstance.dispose(); tutorialInstance = null; }
      [hudLayer, barLayer, menuLayer, dialogLayer, tutorialLayer].forEach((l) => l.remove());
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