// m-render-units sandbox: terrain + unit billboards on tiles, facing and move animation visible.
import * as THREE from 'three';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { unitView } from '../render/units.js';

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2e');

  const map = get(ctx.params.get('map') || 'b1');
  const terrain = buildTerrain(map, scene);
  const rig = lightRig(scene, map.id);
  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  const battle = battleCamera(scene);
  const mid = { x: map.w / 2, y: 0, z: map.h / 2 };
  battle.frame(mid);

  const units = [
    { id: 'seryn', job: 'Ashblade', team: 'player', x: 1, y: 6, facing: 'E' },
    { id: 'tomas', job: 'Ashblade', team: 'player', x: 1, y: 7, facing: 'S' },
    { id: 'heslop', job: 'Emberwright', team: 'player', x: 0, y: 6, facing: 'E' },
    { id: 'e1', job: 'compact-soldier', team: 'enemy', x: 8, y: 4, facing: 'W' },
    { id: 'e2', job: 'compact-soldier', team: 'enemy', x: 9, y: 6, facing: 'W' },
    { id: 'e3', job: 'compact-soldier', team: 'enemy', x: 7, y: 9, facing: 'N' },
  ];
  const views = units.map((u) => unitView(u, scene, map.heights));

  // demo: seryn walks one tile east after 1.5s — shows tile-tile walk animation.
  const b = { units: [{ id: 'seryn', x: 2, y: 6, facing: 'E' }] };

  let t = 0;
  function update(dt) {
    t += dt;
    terrain.update(dt);
    rig.update(dt);
    views.forEach((v) => v.sync(t > 1.5 ? b : null, dt));
    battle.update(dt);
    const p = battle.camera.position;
    cam.position.set(p.x, p.y, p.z);
    cam.lookAt(mid.x, mid.y, mid.z);
  }

  return {
    scene,
    camera: cam,
    update,
    dispose() {
      views.forEach((v) => v.dispose());
      terrain.dispose();
      rig.dispose();
      battle.dispose();
    },
  };
}