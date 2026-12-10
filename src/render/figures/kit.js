// p7-figure-kit: shared parts for chibi figures — materials, outline, rig, animations.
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
  [120, 180, 235, 255].forEach((v, i) => { d[i * 3] = v; d[i * 3 + 1] = v; d[i * 3 + 2] = v; });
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

function part(geo, hex, outline = 1.06) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat(hex));
  m.castShadow = true;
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

export function tint(hex, team) {
  if (team !== 'enemy') return hex;
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(P.team.enemy[1]), 0.45);
  return c.getHex();
}

export function buildLeg(side, clothHex, bootHex) {
  const g = new THREE.Group();
  const leg = part(cap(0.055, 0.16), clothHex);
  leg.position.y = -0.14;
  const boot = part(box(0.14, 0.1, 0.22), bootHex || P.ink);
  boot.position.y = -0.3;
  g.add(leg, boot);
  return { group: g, boot };
}

export function buildArm(side, clothHex, handHex) {
  const g = new THREE.Group();
  const upper = part(cap(0.05, 0.12), clothHex);
  upper.position.y = -0.12;
  const hand = part(box(0.08, 0.08, 0.08), handHex || P.skin);
  hand.position.y = -0.26;
  g.add(upper, hand);
  return { group: g, hand };
}

export function buildTorso(clothHex, beltHex, tabardHex, capeHex) {
  const g = new THREE.Group();
  g.name = 'torso';
  const body = part(box(0.32, 0.38, 0.26), clothHex);
  body.position.y = 0.19;
  const belt = part(box(0.34, 0.06, 0.28), beltHex || P.gold, 0);
  belt.position.y = 0.04;
  if (tabardHex) {
    const tabard = part(box(0.22, 0.28, 0.02), tabardHex, 0);
    tabard.position.set(0, 0.18, 0.14);
    g.add(tabard);
  }
  if (capeHex) {
    const cape = part(box(0.34, 0.36, 0.02), capeHex, 0);
    cape.position.set(0, 0.2, -0.14);
    g.add(cape);
  }
  g.add(body, belt);
  return g;
}

export function buildHead(helmHex, faceHex) {
  const g = new THREE.Group();
  g.name = 'head';
  const helm = part(box(0.28, 0.34, 0.28), helmHex);
  helm.position.y = 0.17;
  const face = part(box(0.2, 0.14, 0.05), faceHex || P.skin, 0);
  face.position.set(0, 0.08, 0.14);
  const eyeL = part(box(0.04, 0.04, 0.02), P.ink, 0);
  eyeL.position.set(-0.06, 0.1, 0.165);
  const eyeR = part(box(0.04, 0.04, 0.02), P.ink, 0);
  eyeR.position.set(0.06, 0.1, 0.165);
  const neck = part(cyl(0.05, 0.05, 0.05), P.skinD, 0);
  neck.position.y = -0.02;
  g.add(helm, face, eyeL, eyeR, neck);
  return g;
}

export function buildSword(gripHex, guardHex, bladeHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const grip = part(cyl(0.015, 0.015, 0.06), gripHex || P.ink, 0);
  grip.rotation.x = Math.PI / 2;
  const guard = part(box(0.1, 0.025, 0.025), guardHex || P.gold, 0);
  guard.position.set(0, 0.02, 0);
  const blade = part(box(0.04, 0.34, 0.012), bladeHex || P.steel);
  blade.position.set(0, 0.2, 0);
  g.add(grip, guard, blade);
  return g;
}

export function makeRig() {
  return {
    torso: new THREE.Group(),
    head: new THREE.Group(),
    armL: new THREE.Group(),
    armR: new THREE.Group(),
    legL: new THREE.Group(),
    legR: new THREE.Group(),
  };
}

export function assembleFigure(rig, parts, root) {
  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  if (parts.torso) rig.torso.add(parts.torso);
  if (parts.head) rig.head.add(parts.head);
  if (parts.armL) rig.armL.add(parts.armL);
  if (parts.armR) rig.armR.add(parts.armR);
  if (parts.legL) rig.legL.add(parts.legL);
  if (parts.legR) rig.legR.add(parts.legR);
  if (parts.weapon) rig.armR.add(parts.weapon);
  if (parts.bootL) rig.legL.add(parts.bootL);
  if (parts.bootR) rig.legR.add(parts.bootR);
  if (parts.handL) rig.armL.add(parts.handL);
  if (parts.handR) rig.armR.add(parts.handR);

  Object.values(rig).forEach((r) => root.add(r));
}

export function makeAnimator(rig, root) {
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
    play(name) { anim = name; t = 0; },
    update(dt) { pose(dt); },
    setFacing(dir) { root.rotation.y = DIRS[dir] ?? 0; },
  };
}

export function makeFigure(root, animator) {
  return {
    group: root,
    play: animator.play,
    update: animator.update,
    setFacing: animator.setFacing,
    flash() {
      root.traverse((o) => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.set('#ffffff'); } });
    },
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}

export { P, mat, part, box, cap, cyl };