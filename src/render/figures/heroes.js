// p7-figure-kit: chibi 3D figures built from code primitives.
import * as THREE from 'three';

const P = {
  ink: '#16101c', steel: '#8a84a0', steelD: '#5c5670',
  gold: '#d0a030', goldL: '#f0d070',
  skin: '#e8b890', skinD: '#c89060',
  cloth: [0x1e2c5a, 0x2e4a9a, 0x5c82d0],
  team: { enemy: [0x241c2c, 0x3a3444, 0x5c5670] },
};

let _grad;
function grad() {
  if (_grad) return _grad;
  const d = new Uint8Array(4 * 3);
  [90, 160, 225, 255].forEach((v, i) => { d[i * 3] = v; d[i * 3 + 1] = v; d[i * 3 + 2] = v; });
  _grad = new THREE.DataTexture(d, 4, 1, THREE.RGBFormat);
  _grad.magFilter = _grad.minFilter = THREE.NearestFilter;
  _grad.needsUpdate = true;
  return _grad;
}

const mats = new Map();
function mat(hex) {
  if (!mats.has(hex)) mats.set(hex, new THREE.MeshToonMaterial({ color: hex, gradientMap: grad() }));
  return mats.get(hex);
}

function part(geo, hex, outline = 1.08) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat(hex));
  g.add(m);
  if (outline) {
    const o = new THREE.Mesh(geo, mat(P.ink));
    o.scale.setScalar(outline);
    o.material = o.material.clone();
    o.material.side = THREE.BackSide;
    g.add(o);
  }
  return g;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 8);
const cyl = (rt, rb, h) => new THREE.CylinderGeometry(rt, rb, h, 10);

export function buildAshblade({ team } = {}) {
  const trio = P.team[team] || P.cloth;
  const [dark] = trio.map((c) => new THREE.Color(c));
  const tint = (h) => { const c = new THREE.Color(h); if (team === 'enemy') c.lerp(dark, 0.45); return c.getHex(); };

  const root = new THREE.Group();
  const rig = { hips: new THREE.Group(), torso: new THREE.Group(), head: new THREE.Group(),
    armL: new THREE.Group(), armR: new THREE.Group(), legL: new THREE.Group(), legR: new THREE.Group(),
    weapon: new THREE.Group() };

  for (const [side, key] of [[-1, 'legL'], [1, 'legR']]) {
    rig[key].position.set(side * 0.09, 0.46, 0);
    const leg = part(cap(0.055, 0.18), tint(0x2e4a9a));
    leg.position.y = -0.18;
    const foot = part(box(0.13, 0.07, 0.2), P.ink, 0);
    foot.position.y = -0.46;
    rig[key].add(leg, foot);
  }

  rig.torso.position.set(0, 0.42, 0);
  const body = part(box(0.3, 0.34, 0.28), tint(0x2e4a9a));
  body.position.y = 0.17;
  const belt = part(box(0.32, 0.05, 0.3), P.gold, 0);
  belt.position.y = 0.08;
  const buckle = part(box(0.06, 0.06, 0.02), P.goldL, 0);
  buckle.position.set(0, 0.08, 0.14);
  const tabard = part(box(0.2, 0.22, 0.02), tint(0x1e2c5a), 0);
  tabard.position.set(0, 0.16, 0.145);
  const cape = part(box(0.3, 0.3, 0.02), tint(0x1e2c5a), 0);
  cape.position.set(0, 0.17, -0.15);
  for (const side of [-1, 1]) {
    const pauldron = part(box(0.12, 0.08, 0.18), P.steel);
    pauldron.position.set(side * 0.21, 0.3, 0);
    rig.torso.add(pauldron);
  }
  rig.torso.add(body, belt, buckle, tabard, cape);

  rig.head.position.set(0, 0.76, 0);
  const helm = part(box(0.26, 0.2, 0.24), P.steel);
  helm.position.y = 0.1;
  const visor = part(box(0.14, 0.02, 0.02), P.ink, 0);
  visor.position.set(0, 0.11, 0.125);
  const neck = part(cyl(0.05, 0.05, 0.04), P.skinD, 0);
  neck.position.y = -0.02;
  rig.head.add(helm, visor, neck);

  for (const [side, key] of [[-1, 'armL'], [1, 'armR']]) {
    rig[key].position.set(side * 0.2, 0.62, 0);
    const arm = part(cap(0.045, 0.14), tint(0x2e4a9a));
    arm.position.y = -0.12;
    const hand = part(box(0.07, 0.07, 0.07), P.skin, 0);
    hand.position.y = -0.26;
    rig[key].add(arm, hand);
  }

  rig.weapon.position.set(0.02, -0.1, 0.05);
  const grip = part(cyl(0.015, 0.015, 0.06), P.ink, 0);
  grip.rotation.x = Math.PI / 2;
  const guard = part(box(0.1, 0.025, 0.025), P.gold, 0);
  guard.position.set(0, 0.02, 0);
  const blade = part(box(0.04, 0.34, 0.012), P.steel);
  blade.position.set(0, 0.2, 0);
  rig.weapon.add(grip, guard, blade);
  rig.armR.add(rig.weapon);

  Object.values(rig).forEach((r) => root.add(r));

  let anim = 'idle', t = 0;
  const BASE = new Map();
  Object.values(rig).forEach((r) => BASE.set(r, { p: r.position.clone(), r: r.rotation.clone() }));
  const reset = () => BASE.forEach((b, r) => { r.position.copy(b.p); r.rotation.copy(b.r); });

  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (x) => x * x * (3 - 2 * x);

  function pose(dt) {
    t += dt;
    reset();
    const b = Math.sin(t * 2.2);
    if (anim === 'idle') {
      rig.torso.rotation.x = b * 0.02;
      rig.head.rotation.x = -b * 0.02;
      rig.armL.rotation.x = b * 0.03;
      rig.armR.rotation.x = -b * 0.03;
    } else if (anim === 'walk') {
      const s = Math.sin(t * 7);
      rig.legL.rotation.x = s * 0.6;
      rig.legR.rotation.x = -s * 0.6;
      rig.armL.rotation.x = -s * 0.45;
      rig.armR.rotation.x = s * 0.45;
      rig.torso.rotation.x = 0.06;
      rig.torso.position.y += Math.abs(s) * 0.02;
    } else if (anim === 'attack') {
      const k = ease(Math.min(1, t / 0.45));
      const swing = k < 0.35 ? -k * 2.2 : lerp(-0.77, 1.4, ease((k - 0.35) / 0.65));
      rig.armR.rotation.x = swing;
      rig.weapon.rotation.x = swing * 0.4;
      rig.torso.rotation.y = -swing * 0.25;
    } else if (anim === 'hit') {
      const k = Math.max(0, 1 - t / 0.3);
      rig.torso.rotation.x = -0.35 * k;
      rig.head.rotation.x = -0.3 * k;
    } else if (anim === 'ko') {
      const k = ease(Math.min(1, t / 0.6));
      rig.torso.rotation.x = -1.5 * k;
      rig.head.rotation.x = -0.3 * k;
      rig.armL.rotation.x = -0.8 * k;
      rig.armR.rotation.x = -0.8 * k;
      rig.legL.rotation.x = 0.3 * k;
      rig.legR.rotation.x = 0.3 * k;
    }
  }

  const DIRS = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };

  return {
    group: root,
    play(name) { anim = name; t = 0; },
    update(dt) { pose(dt); },
    setFacing(dir) { root.rotation.y = DIRS[dir] ?? 0; },
    flash() {
      root.traverse((o) => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.set('#ffffff'); } });
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}

export const HEROES = { ashblade: buildAshblade };
