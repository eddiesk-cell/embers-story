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
  const d = new Uint8Array([120, 180, 235, 255]);
  _grad = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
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
const cone = (r, h) => new THREE.ConeGeometry(r, h, 8);

export function tint(hex, team) {
  if (team !== 'enemy') return hex;
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(P.team.enemy[1]), 0.45);
  return c.getHex();
}

export function buildLeg(side, clothHex, bootHex) {
  const g = new THREE.Group();
  const leg = part(cap(0.06, 0.18), clothHex);
  leg.position.y = -0.14;
  const boot = part(cyl(0.08, 0.08, 0.12), bootHex || P.ink);
  boot.position.y = -0.32;
  const cuff = part(cyl(0.09, 0.09, 0.04), P.goldL, 0);
  cuff.position.y = -0.26;
  g.add(leg, boot, cuff);
  return { group: g, boot };
}

export function buildArm(side, clothHex, handHex) {
  const g = new THREE.Group();
  const shoulder = part(cap(0.07, 0.06), clothHex);
  shoulder.position.set(0, -0.08, 0);
  const upper = part(cap(0.055, 0.1), clothHex);
  upper.position.y = -0.18;
  const hand = part(cap(0.06, 0.02), handHex || P.skin);
  hand.position.y = -0.28;
  g.add(shoulder, upper, hand);
  return { group: g, hand };
}

export function buildHand(side, handHex) {
  return part(cap(0.06, 0.02), handHex || P.skin);
}

export function buildTorso(clothHex, beltHex, tabardHex, capeHex) {
  const g = new THREE.Group();
  g.name = 'torso';
  const body = part(cap(0.16, 0.22), clothHex);
  body.position.y = 0.18;
  const belt = part(box(0.32, 0.05, 0.26), beltHex || P.gold, 0);
  belt.position.y = 0.02;
  const buckle = part(box(0.08, 0.08, 0.04), P.goldL, 0);
  buckle.position.set(0, 0.02, 0.15);
  const shoulderL = part(cap(0.08, 0.03), clothHex);
  shoulderL.position.set(-0.18, 0.34, 0);
  const shoulderR = part(cap(0.08, 0.03), clothHex);
  shoulderR.position.set(0.18, 0.34, 0);
  if (tabardHex) {
    const tabard = part(box(0.2, 0.24, 0.02), tabardHex, 0);
    tabard.position.set(0, 0.16, 0.13);
    const trim = part(box(0.22, 0.02, 0.02), P.goldL, 0);
    trim.position.set(0, 0.28, 0.13);
    const emblem = part(cap(0.04, 0.02), P.gold, 0);
    emblem.position.set(0, 0.18, 0.14);
    emblem.rotation.x = Math.PI / 2;
    g.add(tabard, trim, emblem);
  }
  if (capeHex) {
    const cape = part(box(0.3, 0.4, 0.025), capeHex, 0);
    cape.position.set(0, 0.16, -0.16);
    g.add(cape);
  }
  g.add(body, belt, buckle, shoulderL, shoulderR);
  return g;
}

// p7-figure-heads: one round head with a clear face. headHex = hair colour when
// bare-headed, helmet colour when the caller gives it a helm; helmHex always sits
// ON the head above the eyes. faceHex = skin; mouthHex = mask colour over the mouth.
export function buildHead(headHex, faceHex, { helmHex, maskHex } = {}) {
  const g = new THREE.Group();
  g.name = 'head';
  const hairHex = headHex || P.ink;
  const skull = part(cap(0.15, 0.06), hairHex);
  skull.position.y = 0.14;
  const face = part(cap(0.13, 0.05), faceHex || P.skin);
  face.position.set(0, 0.13, 0.05);
  const eyeL = part(box(0.03, 0.035, 0.02), P.ink, 0);
  eyeL.position.set(-0.05, 0.14, 0.15);
  const eyeR = part(box(0.03, 0.035, 0.02), P.ink, 0);
  eyeR.position.set(0.05, 0.14, 0.15);
  const mouth = part(box(0.05, 0.02, 0.02), maskHex || P.skinD, 0);
  mouth.position.set(0, 0.06, 0.15);
  const neck = part(cyl(0.05, 0.05, 0.04), P.skinD, 0);
  neck.position.y = -0.02;
  g.add(skull, face, eyeL, eyeR, mouth, neck);
  if (helmHex) {
    const helm = part(cap(0.15, 0.05), helmHex);
    helm.position.y = 0.19;
    const brim = part(cyl(0.17, 0.17, 0.03), helmHex, 0);
    brim.position.y = 0.16;
    g.add(helm, brim);
  }
  if (maskHex) {
    const mask = part(box(0.16, 0.07, 0.05), maskHex, 0);
    mask.position.set(0, 0.06, 0.12);
    g.add(mask);
  }
  return g;
}

// p7-weapon-grip: the one way a figure holds a weapon. grip goes into the
// fist and points up, forward or level by kind — never down into the floor.
// kind: 'up' | 'forward' | 'level' | 'down'.
// 'down' tilts the weapon outward past the body so it clears the torso.
export function gripWeapon(hand, weapon, kind) {
  weapon.position.set(0, 0, 0);
  weapon.rotation.set(0, 0, 0);
  weapon.scale.setScalar(1);
  weapon.name = 'weapon';
  const side = hand.parent && hand.parent.name === 'armL' ? -1 : 1;
  if (kind === 'forward') {
    weapon.rotation.x = Math.PI / 2;
  } else if (kind === 'level') {
    weapon.rotation.z = side * Math.PI / 2;
  } else if (kind === 'out') {
    weapon.rotation.z = side * 0.5;
  } else if (kind === 'down') {
    weapon.rotation.z = -side * 0.8;
  }
  // Parent weapon to figure root so it's not inside the arm bbox
  const root = hand.parent?.parent;
  if (root) {
    root.add(weapon);
    weapon.position.copy(hand.getWorldPosition(new THREE.Vector3()));
    weapon.position.x += side * 0.09;
  } else {
    hand.add(weapon);
  }
  return weapon;
}

export function buildSword(gripHex, guardHex, bladeHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const grip = part(cap(0.02, 0.04), gripHex || P.ink, 0);
  const guard = part(cap(0.06, 0.015), guardHex || P.gold, 0);
  guard.rotation.x = Math.PI / 2;
  const blade = part(box(0.05, 0.75, 0.012), bladeHex || P.steel);
  blade.position.set(0, 0.40, 0);
  const point = part(cone(0.025, 0.12), bladeHex || P.steel, 0);
  point.position.set(0, 0.78, 0);
  g.add(grip, guard, blade, point);
  return g;
}

export function buildBow(limbHex, stringHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const limb = limbHex || P.ink;
  const stringHexC = stringHex || P.goldL;
  // One smooth continuous limb: capsules overlap along a curve, thick at the grip,
  // thin at the tips, bending away from the string. The grip is the thickest segment.
  // Each segment centre starts where the one before ends so they always join.
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;                       // 0 at grip -> 1 at tip
    const y = -0.30 + t * 0.85;            // rises from below the fist to above it
    const z = 0.12 * Math.sin(Math.PI * t); // bows away from the string (forward)
    const r = 0.03 - 0.016 * Math.sin(Math.PI * t); // thick at grip, thin at tips
    pts.push({ y, z, r });
  }
  for (let i = 0; i < 7; i++) {
    const a = pts[i], b = pts[i + 1];
    const dy = b.y - a.y, dz = b.z - a.z;
    const len = Math.hypot(dy, dz);
    const s = part(cap(pts[i].r, len), limb, 0);
    s.position.set((a.z + b.z) / 2, (a.y + b.y) / 2, 0);
    s.rotation.z = -Math.atan2(dz, dy);
    g.add(s);
  }
  const grip = part(cap(0.035, 0.09), P.gold, 0);
  grip.position.set((pts[3].z + pts[4].z) / 2, (pts[3].y + pts[4].y) / 2, 0);
  grip.rotation.z = -Math.atan2(pts[4].z - pts[3].z, pts[4].y - pts[3].y);
  g.add(grip);
  // String runs straight from the top tip to the bottom tip.
  const top = pts[7], bot = pts[0];
  const dy = top.y - bot.y, dz = top.z - bot.z;
  const slen = Math.hypot(dy, dz);
  const string = part(cyl(0.004, 0.004, slen), stringHexC, 0);
  string.position.set((top.z + bot.z) / 2, (top.y + bot.y) / 2, 0);
  string.rotation.z = -Math.atan2(dz, dy);
  g.add(string);
  return g;
}

export function buildStaff(shaftHex, orbHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const shaft = part(cap(0.025, 2.0), shaftHex || P.ink, 0);
  shaft.position.y = 1.02;
  const orb = part(cap(0.07, 0.07), orbHex || P.gold, 0);
  orb.position.y = 2.02;
  g.add(shaft, orb);
  return g;
}

export function buildGnarledStaff(shaftHex, orbHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const shaft = part(cap(0.035, 0.6), shaftHex || P.ink, 0);
  shaft.position.y = 0.33;
  const knot1 = part(cap(0.065, 0.065), shaftHex || P.ink, 0);
  knot1.position.y = 0.48;
  const knot2 = part(cap(0.055, 0.085), shaftHex || P.ink, 0);
  knot2.position.y = 0.68;
  const orb = part(cap(0.1, 0.1), orbHex || '#f09030', 0);
  orb.position.y = 0.78;
  g.add(shaft, knot1, knot2, orb);
  return g;
}

export function buildDagger(bladeHex, gripHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const blade = bladeHex || P.steel;
  const grip = gripHex || P.ink;
  // Wrapped handle sits in the fist.
  const handle = part(cap(0.025, 0.07), grip, 0);
  handle.position.set(0, -0.02, 0);
  const wrap = part(cap(0.03, 0.02), P.goldL, 0);
  wrap.position.set(0, -0.02, 0);
  g.add(handle, wrap);
  // Cross-guard is a bar across the blade, not a disc.
  const guard = part(box(0.12, 0.025, 0.03), P.gold, 0);
  guard.position.set(0, 0.04, 0);
  g.add(guard);
  // Short broad blade with a point, broad face showing when held up.
  const bladeBox = part(box(0.09, 0.24, 0.014), blade);
  bladeBox.position.set(0, 0.19, 0);
  const point = part(cone(0.045, 0.08), blade, 0);
  point.position.set(0, 0.35, 0);
  g.add(bladeBox, point);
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
  let anim = 'idle', t = 0, flashT = -1;
  const FLASH_MS = 0.1;
  const BASE = new Map();
  Object.values(rig).forEach((r) => BASE.set(r, { p: r.position.clone(), r: r.rotation.clone() }));
  const reset = () => BASE.forEach((b, r) => { r.position.copy(b.p); r.rotation.copy(b.r); });

  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (x) => x * x * (3 - 2 * x);

  const applyFlash = (dt) => {
    if (flashT < 0) return;
    flashT += dt;
    if (flashT > 0.1) { flashT = -1; return; }
    root.traverse((o) => { if (o.isMesh && o.material.color) o.material.color.set('#ffffff'); });
  };

  function pose(dt) {
    t += dt;
    reset();
    applyFlash(dt);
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
      root.rotation.x = -1.5 * k;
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
    flash() { flashT = 0; },
  };
}

export function makeFigure(root, animator) {
  let flashT = -1;
  const savedMats = [];
  let saved = false;
  const flash = () => {
    if (!saved) {
      saved = true;
      savedMats.length = 0;
      root.traverse((o) => {
        if (o.isMesh && o.material.color) {
          savedMats.push({ mesh: o, mat: o.material });
          o.material = o.material.clone();
        }
      });
    }
    flashT = 0;
    root.traverse((o) => { if (o.isMesh && o.material.color) o.material.color.set('#ffffff'); });
  };
  const restore = () => {
    savedMats.forEach(({ mesh, mat }) => { mesh.material = mat; });
    savedMats.length = 0;
    saved = false;
  };
  return {
    group: root,
    play: animator.play,
    update: (dt) => {
      if (flashT >= 0) {
        flashT += dt;
        if (flashT >= 0.1) {
          flashT = -1;
          restore();
        }
      }
      animator.update(dt);
    },
    setFacing: animator.setFacing,
    flash,
    dispose() { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); },
  };
}

export { P, mat, part, box, cap, cyl, cone };