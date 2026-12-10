import * as THREE from 'three';
import { scene } from '../data/story/index.js';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { createPostfx } from '../render/postfx.js';
import { playDialogue } from '../ui/dialogbox.js';
import { playTrack } from '../audio/tracks/index.js';
import { getState } from '../core/state.js';
import { save } from '../core/save.js';
import { emit } from '../core/events.js';
import { nextScene } from '../core/flow.js';
import { JOBS } from '../data/jobs.js';

// Battle map closest to the scene's place; camera still (ARCHITECTURE §Scenes).
const MAP_FOR = { S1: 'b1', S2: 'b1', S3: 'b3', S4: 'b3', S5: 'b4', S6: 'b5', S7: 'b1' };

// Party changes on scene completion: remove ids, add {id, name, job}.
const PARTY_CHANGES = {
  S2: { remove: ['tomas', 'heslop'], add: [{ id: 'kestrel', name: 'Kestrel', job: 'longshot' }] },
  S3: { remove: [], add: [{ id: 'marrow', name: 'Marrow', job: 'hearthkeeper' }] },
  S4: { remove: [], add: [{ id: 'ash', name: 'Ash', job: 'emberwright' }, { id: 'vess', name: 'Vess', job: 'silkcut' }] },
};

const JOB_BY_ID = Object.fromEntries(Object.keys(JOBS).map((k) => [k.toLowerCase(), k]));

export async function create(ctx) {
  const { ui, goto } = ctx;
  const id = (ctx.params.get('story') || 'S1').toUpperCase();

  const mapId = MAP_FOR[id] || 'b1';
  const map = get(mapId);

  const scene3 = new THREE.Scene();
  scene3.background = new THREE.Color('#101828');

  if (map) {
    const terrain = buildTerrain(map, scene3);
    const rig = lightRig(scene3, mapId);

    const battle = battleCamera({ lookAt: () => {} });
    const [w, h] = map.size;
    const mid = { x: (w - 1) / 2, y: 0, z: (h - 1) / 2 };
    battle.frame(mid);
    battle.rotate(0);

    const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
    const sync = () => {
      cam.position.set(battle.camera.position.x, battle.camera.position.y, battle.camera.position.z);
      cam.lookAt(mid.x, mid.y, mid.z);
    };
    sync();

    const postfx = createPostfx(ctx.renderer, scene3, cam);
    postfx.setMap(mapId);
    postfx.setFocus(new THREE.Vector3(mid.x, 1, mid.z));
    postfx.setSize(window.innerWidth, window.innerHeight);

    const onResize = () => {
      postfx.setSize(window.innerWidth, window.innerHeight);
      cam.aspect = window.innerWidth / window.innerHeight;
      cam.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    playTrack('STORY');

    const layer = document.createElement('div');
    layer.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none';
    ui.appendChild(layer);

    let dialogue = null;

    const end = () => {
      const state = getState();
      const change = PARTY_CHANGES[id];
      if (change) {
        for (const rid of change.remove) {
          const i = state.party.findIndex((u) => u.id === rid);
          if (i >= 0) state.party.splice(i, 1);
        }
        const avg = Math.floor(state.party.reduce((n, u) => n + u.level, 0) / Math.max(1, state.party.length));
        for (const a of change.add) {
          if (state.party.some((u) => u.id === a.id)) continue;
          const base = JOBS[JOB_BY_ID[a.job] || a.job]?.base || {};
          const proto = state.party[0];
          state.party.push({
            ...proto,
            id: a.id, name: a.name, job: a.job, level: avg,
            hp: base.HP ?? proto.hp, mp: base.MP ?? proto.mp,
            jp: { ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0 },
            abilities: { learned: [], equipped: { actives: [], reaction: null, support: null } },
            equipment: { weapon: null, armor: null, helm: null, accessory: null },
            lost: false, recruit: false,
          });
        }
      }
      state.flags[id.toLowerCase()] = true;
      emit('story:flag', { flag: id.toLowerCase() });
      save(state);
      const next = nextScene(getState());
      goto(next.name, next.params);
    };

    dialogue = playDialogue(scene3, layer, end);
    dialogue.play(scene(id));

    window.__ember.ready = true;

    return {
      scene: scene3,
      camera: cam,
      postfx,
      update(dt) {
        terrain.update(dt);
        rig.update(dt);
        battle.update(dt);
        sync();
        postfx.render(dt);
      },
      dispose() {
        window.removeEventListener('resize', onResize);
        dialogue.dispose();
        layer.remove();
        terrain.dispose();
        rig.dispose();
        battle.dispose();
        scene3.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); });
      },
    };
  }

  // No map fallback: plain backdrop so the dialogue still plays.
  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 5);
  scene3.add(new THREE.AmbientLight('#ffffff', 0.8));

  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none';
  ui.appendChild(layer);
  playTrack('STORY');
  const dialogue = playDialogue(scene3, layer, end2());
  dialogue.play(scene(id));
  window.__ember.ready = true;

  function end2() {
    const state = getState();
    state.flags[id.toLowerCase()] = true;
    emit('story:flag', { flag: id.toLowerCase() });
    save(state);
    const next = nextScene(getState());
    goto(next.name, next.params);
  }

  return {
    scene: scene3,
    camera: cam,
    update() {},
    dispose() { dialogue.dispose(); layer.remove(); },
  };
}