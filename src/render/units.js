// m-render-units — unit 3D figures on tiles: facing + move animation (ART §3/§4).
// Exports: unitView(unit, scene, heights) -> {sync(b), lunge, hit, dispose()}. Imports three, figures/index.js, battle/grid.js.
import * as THREE from 'three';
import { buildFigure } from './figures/index.js';
import { facingBonus } from '../battle/grid.js';

// ART §4: step lasts 6 x 110ms, idle breathes on the same clock the figure rig expects.
const WALK = { frames: 6, ms: 110 };
const IDLE = { ms: 160 };
const SCALE = 1.9;
const RING = { player: 0x5c82d0, enemy: 0xd06a5c };

// soft round blob under the feet; one shared texture for every unit
let _shadowTex;
function shadowTex() {
  if (_shadowTex) return _shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,0.55)');
  r.addColorStop(0.55, 'rgba(0,0,0,0.30)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  _shadowTex = new THREE.CanvasTexture(c);
  return _shadowTex;
}

export function unitView(unit, scene, heights) {
  const team = unit.team === 'enemy' || unit.side === 'enemy' ? 'enemy' : 'player';
  const figId = team === 'enemy' ? unit.id.replace(/-\d+$/, '') : String(unit.job ?? 'ashblade').toLowerCase();
  let fig;
  try {
    fig = buildFigure(figId, { team });
  } catch (err) {
    console.error(`unknown figure '${figId}' for unit '${unit.id}'`);
    fig = buildFigure('ashblade', { team }); // shortcut: unknown figure still gets a body
  }
  const group = fig.group;
  group.scale.setScalar(SCALE);
  group.userData.unitId = unit.id;

  const tileTop = (x, y) => (heights && heights[y] && heights[y][x] != null ? heights[y][x] : 0);
  let tile = { x: unit.x | 0, y: unit.y | 0 };
  const top = tileTop(tile.x, tile.y);

  // team-coloured ring + soft round shadow, both follow the figure
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.46, 24),
    new THREE.MeshBasicMaterial({ color: RING[team], transparent: true, opacity: 0.85, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;

  group.position.set(tile.x + 0.5, top, tile.y + 0.5);
  ring.position.y = 0.02;
  shadow.position.y = 0.01;
  scene.add(group);
  group.add(ring, shadow);
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.castShadow || o.parent?.parent === group; });

  let facing = unit.facing ?? 'S';
  fig.setFacing(facing);
  let animT = 0;
  let animName = 'idle';
  let moving = false;
  let lunging = false, lungeT = 0, lungeDir = { x: 0, z: 0 };
  let flashing = false, flashT = 0, shakeT = -1, koPlayed = false;
  const from = { x: group.position.x, y: group.position.y, z: group.position.z };
  const to = { x: group.position.x, y: group.position.y, z: group.position.z };

  function lunge(dx, dz) {
    const target = { x: unit.x + dx, y: unit.y + dz };
    const tdx = target.x - tile.x, tdy = target.y - tile.y;
    facing = Math.abs(tdx) >= Math.abs(tdy) ? (tdx > 0 ? 'E' : 'W') : (tdy > 0 ? 'S' : 'N');
    fig.setFacing(facing);
    lungeDir = { x: dx, z: dz };
    lunging = true;
    lungeT = 0;
    animName = 'attack';
    animT = 0;
    fig.play('attack');
  }

  function hit() {
    flashing = true;
    flashT = 0;
    shakeT = 0;
    animName = 'hit';
    animT = 0;
    fig.play('hit');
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
      fig.setFacing(facing);
      tile = { x: nx, y: ny };
      from.x = group.position.x; from.y = group.position.y; from.z = group.position.z;
      to.x = nx + 0.5; to.y = tileTop(nx, ny); to.z = ny + 0.5;
      moving = true;
      animT = 0;
      animName = 'walk';
      fig.play('walk');
    }
    if (moving) {
      animT += dt;
      const stepS = (WALK.frames * WALK.ms) / 1000;
      const f = Math.min(animT / stepS, 1);
      group.position.x = from.x + (to.x - from.x) * f;
      group.position.z = from.z + (to.z - from.z) * f;
      group.position.y = from.y + (to.y - from.y) * f + Math.sin(f * Math.PI) * 0.1;
      if (f >= 1) { moving = false; animT = 0; animName = 'idle'; fig.play('idle'); }
    } else if (lunging) {
      lungeT += dt;
      const lf = Math.min(lungeT / 0.3, 1);
      const ease = Math.sin(lf * Math.PI) * 0.3;
      group.position.x = to.x + lungeDir.x * ease;
      group.position.z = to.z + lungeDir.z * ease;
      if (lf >= 1) { lunging = false; lungeT = 0; animName = 'idle'; fig.play('idle'); }
    }
    if (u.hp <= 0 && !koPlayed) {
      koPlayed = true;
      animName = 'ko';
      animT = 0;
      fig.play('ko');
      fig.update(0.6);
    } else if (u.hp > 0 && koPlayed) {
      koPlayed = false;
      animName = 'idle';
      animT = 0;
      fig.play('idle');
    }
    if (animName === 'ko') {
      animT += dt;
      if (animT >= 0.6) {
        animT = 0;
        fig.play('ko');
        fig.update(0.6);
      }
    }
    if (animName === 'attack') {
      animT += dt;
      if (animT > 0.45) {
        animName = 'idle';
        fig.play('idle');
      }
    } else if (animName === 'hit') {
      animT += dt;
      if (animT > 0.3) {
        animName = 'idle';
        fig.play('idle');
      }
    }
    fig.update(dt);
    group.updateMatrixWorld(true);

    if (flashing) {
      flashT += dt;
      if (flashT < 0.1) {
        if (flashT >= dt * 0.5) fig.flash();
      } else if (flashT < 0.1 + dt) {
        flashing = false;
      }
    }

    if (shakeT >= 0) {
      shakeT += dt;
      const intensity = Math.max(0, 1 - shakeT / 0.15) * 0.05;
      group.position.x = to.x + Math.sin(shakeT * 30) * intensity;
      if (shakeT >= 0.15) { shakeT = -1; }
    }
  }

  return {
    sync,
    lunge,
    hit,
    group,
    facing() { return facing; },
    facingBonusVs(def) { return facingBonus({ facing }, def); },
    dispose() {
      scene.remove(group);
      ring.geometry.dispose();
      ring.material.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
      fig.dispose();
    },
  };
}