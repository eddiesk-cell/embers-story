import { getState } from '../core/state.js';
import { startBattle, battleUpdate, command } from '../battle/engine.js';
import { chooseAction } from '../battle/ai.js';
import { buildTerrain } from '../render/terrain.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { createPostfx } from '../render/postfx.js';
import { unitView } from '../render/units.js';
import { attachVfx } from '../render/vfx.js';
import { on } from '../core/events.js';
import { nextScene } from '../core/flow.js';

// part B: player commands

export function create(ctx) {
  const { THREE, renderer, params } = ctx;
  const n = Math.max(1, +params.battle || 1);
  const mapId = 'b' + n;
  const seed = +(params.seed || 1);
  const autoplay = params.autoplay === '1';

  const b = startBattle(mapId, getState().party, { seed });
  const scene = new THREE.Scene();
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

  const beats = [];
  const BEAT = 0.45;
  const offs = [
    on('unit:moved', () => beats.push(BEAT)),
    on('unit:damaged', () => beats.push(BEAT)),
    on('ability:cast', () => beats.push(BEAT)),
    on('unit:ko', () => beats.push(BEAT)),
  ];

  let ended = false;
  window.__ember = window.__ember || {};
  window.__ember.battle = { turn: b.turnCount, result: b.phase, map: mapId };

  return {
    scene,
    camera: realCam,
    update(dt) {
      if (beats.length) {
        beats[0] -= dt;
        if (beats[0] <= 0) beats.shift();
      } else if (b.phase === 'playing') {
        if (b.waiting && autoplay) {
          const a = chooseAction(b, b.active);
          if (!command(b, a)) command(b, { kind: 'wait', facing: 'S' });
        } else if (!b.waiting) {
          battleUpdate(b, dt);
        }
        if (b.phase !== 'playing' && !ended) {
          ended = true;
          const nxt = nextScene(getState());
          ctx.goto(nxt.name, nxt.params);
        }
      }
      for (const u of b.units) {
        const v = views.get(u.id);
        if (v) v.sync(b, dt);
      }
      vfx.update(dt);
      lights.update(dt);
      cam.update(dt);
      const p = cam.camera.position;
      realCam.position.set(p.x, p.y, p.z);
      realCam.lookAt(mid, 0, mid);
      postfx.render(dt);
      window.__ember.battle = { turn: b.turnCount, result: b.phase, map: mapId };
    },
    dispose() {
      offs.forEach(fn => fn());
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