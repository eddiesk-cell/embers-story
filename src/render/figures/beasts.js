// p7-figure-beasts: chibi monster figures built from kit parts.
import * as THREE from 'three';
import { P, part, box, cap, cyl, cone, makeRig, makeAnimator, makeFigure } from './kit.js';

const C = {
  wolf: P.steel, wolfD: P.ink, wolfM: '#4c4458', ember: '#c23c14', emberL: '#ffa02e', glow: '#ffd766',
  moss: '#41634a', mossD: '#2a4430', mossL: '#6a8a62', water: '#6ab4d0',
  stone: P.steel, stoneD: P.steelD,
  dirt: '#6a5038', dirtD: '#4a3428', red: '#b03030',
  lavaD: '#5a1408', lavaM: '#c23c14', lavaL: '#ffa02e',
  bone: '#d8ccb4',
};

const ease = (x) => x * x * (3 - 2 * x);

function poseOf(rig, root, anims, { walk, attack, hit, ko, idle } = {}) {
  let anim = 'idle', t = 0;
  const BASE = new Map();
  Object.values(rig).forEach((r) => BASE.set(r, { p: r.position.clone(), r: r.rotation.clone() }));
  const reset = () => BASE.forEach((b, r) => { r.position.copy(b.p); r.rotation.copy(b.r); });

  function pose(dt) {
    t += dt;
    reset();
    const b = Math.sin(t * 2.2);
    const a = anims[anim];
    if (!a) return;
    if (anim === 'idle') {
      if (idle) idle(rig, b); else { rig.torso.rotation.x = b * 0.02; rig.head.rotation.x = -b * 0.02; }
    } else if (anim === 'walk') walk(rig, Math.sin(t * 7), a);
    else if (anim === 'attack') attack(rig, ease(Math.min(1, t / (a.dur ?? 0.45))), a);
    else if (anim === 'hit') hit(rig, Math.max(0, 1 - t / (a.dur ?? 0.3)), a);
    else if (anim === 'ko') ko(rig, ease(Math.min(1, t / (a.dur ?? 0.6))), a);
  }

  const DIRS = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
  return {
    play(name) { anim = name; t = 0; },
    update(dt) { pose(dt); },
    setFacing(dir) { root.rotation.y = DIRS[dir] ?? 0; },
  };
}

function swingAttack(rig, k) {
  const swing = k < 0.35 ? -k * 2.2 : -0.77 + (1.4 + 0.77) * ease((k - 0.35) / 0.65);
  rig.armR.rotation.x = swing;
  rig.torso.rotation.y = -swing * 0.25;
}

function makeEyes(positions, hex, r = 0.022) {
  const g = new THREE.Group();
  g.name = 'eyes';
  for (const p of positions) {
    const eye = part(cap(r, 0.005), hex, 0);
    eye.position.set(...p);
    g.add(eye);
  }
  return g;
}

export function buildEmberwolf({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';

  // Body: long capsule along Z (front-to-back), low to ground
  const bodyG = new THREE.Group();
  bodyG.name = 'body';
  const torso = part(cap(0.14, 0.35), C.wolf);
  torso.rotation.x = Math.PI / 2;
  torso.position.y = 0.18;
  const hump = part(cap(0.1, 0.12), C.wolfM);
  hump.position.set(0, 0.28, -0.05);
  for (let i = 0; i < 4; i++) {
    const spot = part(cap(0.035, 0.01), i % 2 ? C.ember : C.emberL, 0);
    spot.rotation.x = Math.PI / 2;
    spot.position.set(-0.12 + i * 0.08, 0.32, 0.02);
    bodyG.add(spot);
  }
  bodyG.add(torso, hump);

  // Head group: snout +Z, two ears on top, glowing eyes
  const headG = new THREE.Group();
  headG.name = 'head';
  const skull = part(cap(0.11, 0.08), C.wolf);
  skull.position.set(0, 0, 0.08);
  const snout = part(cone(0.06, 0.16), C.wolfM);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, 0.18);
  for (const x of [-0.07, 0.07]) {
    const ear = part(cone(0.04, 0.09), C.wolfD);
    ear.position.set(x, 0.14, 0.02);
    ear.rotation.x = -0.2;
    headG.add(ear);
  }
  const eyesG = makeEyes([[-0.06, 0.04, 0.22], [0.06, 0.04, 0.22]], C.glow);
  headG.add(skull, snout, eyesG);

  // Tail: bushy, swept up behind
  const tail = part(cap(0.05, 0.12), C.wolfM);
  tail.position.set(0, 0.28, -0.22);
  tail.rotation.x = -0.8;
  const tailTip = part(cap(0.055, 0.03), C.wolf, 0);
  tailTip.position.set(0, 0.07, -0.04);
  tail.add(tailTip);
  bodyG.add(tail);

  // Four legs: front pair (legFL, legFR) on armL/armR, rear pair (legBL, legBR) on legL/legR
  const mkLeg = (name) => {
    const g = new THREE.Group();
    g.name = name;
    const upper = part(cap(0.05, 0.18), C.wolf);
    upper.position.y = -0.09;
    const paw = part(cap(0.06, 0.02), C.wolfD);
    paw.position.y = -0.2;
    const claw = part(cone(0.02, 0.05), C.bone, 0);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(0, -0.22, 0.05);
    g.add(upper, paw, claw);
    return g;
  };

  // Position rig: low crouching wolf body
  rig.torso.position.set(0, 0.25, 0);
  rig.head.position.set(0, 0.45, 0.22);
  rig.armL.position.set(-0.14, 0.35, 0.15);
  rig.armR.position.set(0.14, 0.35, 0.15);
  rig.legL.position.set(-0.12, 0.35, -0.15);
  rig.legR.position.set(0.12, 0.35, -0.15);

  rig.armL.add(mkLeg('legFL'));
  rig.armR.add(mkLeg('legFR'));
  rig.legL.add(mkLeg('legBL'));
  rig.legR.add(mkLeg('legBR'));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(bodyG);
  rig.head.add(headG);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.5;
      r.legR.rotation.x = -s * 0.5;
      r.armL.rotation.x = -s * 0.5;
      r.armR.rotation.x = s * 0.5;
      r.torso.rotation.x = 0.05;
    },
    idle: (r, b) => { r.torso.rotation.x = b * 0.02; r.head.rotation.x = -b * 0.02; },
    attack: (r, k) => { r.torso.rotation.x = 0.25 * ease(k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6); r.head.rotation.x = -0.2; r.armL.rotation.x = -0.3 * k; },
    hit: (r, k) => { r.torso.rotation.x = -0.3 * k; r.head.rotation.x = -0.25 * k; },
    ko: (r, k) => { r.torso.rotation.z = -1.4 * k; r.head.rotation.x = -0.3 * k; },
  });
  return makeFigure(root, animator);
}

export function buildMossToad({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';

  // Wide squat body with pale belly and moss patches on the back
  const bodyG = new THREE.Group();
  bodyG.name = 'body';
  const torso = part(cap(0.24, 0.1), C.moss);
  torso.position.y = 0.14;
  const belly = part(cap(0.2, 0.06), C.bone, 0);
  belly.position.set(0, 0.08, 0.12);
  bodyG.add(torso, belly);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    const lump = part(cap(0.055, 0.02), i % 2 ? C.mossD : C.mossL, 0);
    lump.rotation.x = Math.PI / 2;
    lump.position.set(Math.cos(a) * 0.16, 0.32 - Math.abs(Math.cos(a)) * 0.04, -0.08 + Math.sin(a) * 0.14);
    bodyG.add(lump);
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.09 + i * 0.09, z = -0.16 + (i % 2) * 0.09;
    const stem = part(cyl(0.02, 0.028, 0.07), C.bone, 0);
    stem.position.set(x, 0.33, z);
    const shroom = part(cap(0.045, 0.005), C.red, 0);
    shroom.position.set(x, 0.375, z);
    bodyG.add(stem, shroom);
  }

  // Wide flat head, wider than tall: mouth line lies on the face, raised eyes with pupils
  const headG = new THREE.Group();
  headG.name = 'head';
  const skull = part(cap(0.15, 0.16), C.moss);
  skull.rotation.z = Math.PI / 2;
  skull.scale.set(1, 0.9, 0.75);
  skull.position.y = 0.02;
  const mouth = part(box(0.24, 0.03, 0.03), C.mossD, 0);
  mouth.position.set(0, 0.0, 0.115);
  for (const x of [-0.09, 0.09]) {
    const dome = part(cap(0.055, 0.025), C.mossL);
    dome.position.set(x, 0.12, 0.06);
    headG.add(dome);
  }
  const eyesG = makeEyes([[-0.09, 0.14, 0.11], [0.09, 0.14, 0.11]], C.glow, 0.035);
  eyesG.children.forEach((e) => {
    const pupil = part(cap(0.015, 0.005), P.ink, 0);
    pupil.position.set(e.position.x, e.position.y, e.position.z + 0.03);
    headG.add(pupil);
  });
  headG.add(skull, mouth, eyesG);

  // Folded hind legs (thigh + folded calf + foot), splayed front feet
  const mkLeg = () => {
    const g = new THREE.Group();
    const thigh = part(cap(0.08, 0.1), C.moss);
    thigh.position.set(0, 0.02, -0.04);
    thigh.rotation.x = 0.7;
    const calf = part(cap(0.055, 0.08), C.mossD);
    calf.position.set(0, -0.05, 0.05);
    calf.rotation.x = -0.5;
    const foot = part(cap(0.08, 0.03), C.mossD);
    foot.position.set(0, -0.12, 0.14);
    g.add(thigh, calf, foot);
    return g;
  };
  const mkArm = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const limb = part(cap(0.05, 0.06), C.moss);
    limb.position.y = -0.06;
    const foot = part(cap(0.05, 0.02), C.mossD);
    foot.position.set(0, -0.12, 0.03);
    for (let i = -1; i <= 1; i++) {
      const toe = part(cap(0.018, 0.015), C.mossD, 0);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(i * 0.035, -0.13, 0.09);
      g.add(toe);
    }
    g.add(limb, foot);
    return g;
  };

  rig.torso.position.set(0, 0.1, 0);
  rig.head.position.set(0, 0.32, 0.36);
  rig.armL.position.set(-0.2, 0.28, 0.12);
  rig.armR.position.set(0.2, 0.28, 0.12);
  rig.legL.position.set(-0.18, 0.24, -0.12);
  rig.legR.position.set(0.18, 0.24, -0.12);

  rig.armL.add(mkArm('armL'));
  rig.armR.add(mkArm('armR'));
  rig.legL.add(mkLeg());
  rig.legR.add(mkLeg());

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(bodyG);
  rig.head.add(headG);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      const hop = Math.abs(Math.sin(s * 7));
      r.legL.rotation.x = -0.3 * hop;
      r.legR.rotation.x = -0.3 * hop;
      r.armL.rotation.x = -0.5 * hop;
      r.armR.rotation.x = -0.5 * hop;
      r.torso.rotation.x = -0.1 * hop;
    },
    idle: (r, b) => { r.torso.scale.setScalar(1 + b * 0.03); },
    attack: (r, k) => {
      r.head.position.z = 0.54 + 0.3 * ease(k < 0.5 ? k / 0.5 : 1 - (k - 0.5) / 0.5);
      r.head.rotation.x = -0.2 * k;
      r.torso.rotation.x = 0.12 * k;
    },
    hit: (r, k) => { r.torso.rotation.x = -0.3 * k; r.head.rotation.x = -0.25 * k; },
    ko: (r, k) => { r.torso.rotation.x = -1.4 * k; r.head.rotation.x = -0.3 * k; },
  });
  return makeFigure(root, animator);
}

export function buildAshWraith({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';

  // Robe: wide ragged hem below, narrow shoulders above, so it widens downward
  const bodyG = new THREE.Group();
  bodyG.name = 'body';
  const robe = part(cone(0.15, 0.55), C.stoneD);
  robe.position.y = 0.27;
  const hem = [];
  for (let i = 0; i < 6; i++) {
    const len = 0.12 + (i % 3) * 0.05;
    const strip = part(cone(0.045, len), C.stoneD);
    strip.rotation.x = Math.PI;
    strip.position.set(-0.1 + i * 0.04, 0.05 - len / 2, (i % 2) * 0.06 - 0.03);
    hem.push(strip);
    bodyG.add(strip);
  }
  bodyG.add(robe);
  // Drifting embers close to the body
  for (const [ex, ey, ez] of [[0.2, 0.4, 0.1], [-0.14, 0.45, -0.02], [0.05, 0.15, 0.18]]) {
    const ember = part(cap(0.02, 0.005), C.emberL, 0);
    ember.position.set(ex, ey, ez);
    bodyG.add(ember);
  }

  // Deep hood: stone shell with dark interior and two glowing eyes inside
  const headG = new THREE.Group();
  headG.name = 'head';
  const hood = part(cap(0.15, 0.08), C.stoneD);
  hood.position.y = 0.06;
  const brow = part(cone(0.16, 0.12), C.stoneD);
  brow.position.set(0, 0.14, 0.02);
  const dark = part(cap(0.11, 0.05), P.ink, 0);
  dark.position.set(0, 0.05, 0.1);
  const eyesG = makeEyes([[-0.05, 0.07, 0.17], [0.05, 0.07, 0.17]], C.glow, 0.03);
  headG.add(hood, brow, dark, eyesG);

  // Thin arms out of wide sleeves, ending in clawed hands
  const mkArm = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const sleeve = part(cone(0.09, 0.16), C.stoneD);
    sleeve.position.y = -0.08;
    const arm = part(cap(0.035, 0.14), C.stone);
    arm.position.y = -0.18;
    const hand = part(cap(0.04, 0.02), C.stoneD);
    hand.position.y = -0.28;
    for (const dx of [-0.025, 0, 0.025]) {
      const claw = part(cone(0.014, 0.06), C.stone, 0);
      claw.rotation.x = Math.PI;
      claw.position.set(dx, -0.33, 0.01);
      g.add(claw);
    }
    g.add(sleeve, arm, hand);
    return g;
  };

  // Floating: legL/legR carry the two long hem wisps that trail below
  const wispL = new THREE.Group();
  wispL.name = 'legL';
  const wl = part(cone(0.05, 0.32), C.stoneD);
  wl.rotation.x = Math.PI;
  wl.position.y = -0.16;
  wispL.add(wl);
  const wispR = new THREE.Group();
  wispR.name = 'legR';
  const wr = part(cone(0.04, 0.22), C.stoneD);
  wr.rotation.x = Math.PI;
  wr.position.y = -0.11;
  wispR.add(wr);

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.85, 0.06);
  rig.armL.position.set(-0.24, 0.72, 0);
  rig.armR.position.set(0.24, 0.72, 0);
  rig.legL.position.set(-0.08, 0.3, 0);
  rig.legR.position.set(0.08, 0.3, 0);

  rig.armL.add(mkArm('armL'));
  rig.armR.add(mkArm('armR'));
  rig.legL.add(wispL);
  rig.legR.add(wispR);

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(bodyG);
  rig.head.add(headG);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.torso.position.y += Math.abs(s) * 0.03;
      r.torso.rotation.z = s * 0.1;
      r.armL.rotation.x = s * 0.2;
      r.armR.rotation.x = -s * 0.2;
    },
    idle: (r, b) => { r.torso.position.y += b * 0.02; r.torso.rotation.z = b * 0.05; r.head.rotation.z = -b * 0.03; },
    attack: (r, k) => { r.armR.rotation.x = -1.5 * ease(k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6); r.torso.rotation.x = -0.2 * k; },
    hit: (r, k) => { r.torso.rotation.z = 0.3 * k; r.head.rotation.z = -0.25 * k; },
    ko: (r, k) => { r.torso.rotation.z = -1.3 * k; r.torso.position.y -= 0.15 * k; r.head.rotation.z = -0.3 * k; },
  });
  return makeFigure(root, animator);
}

export function buildBridgeTroll({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';

  // Hunched body: big back, belly, huge arms reaching to ground
  const bodyG = new THREE.Group();
  bodyG.name = 'body';
  const back = part(cap(0.28, 0.2), C.dirt);
  back.position.set(0, 0.22, -0.06);
  const belly = part(cap(0.2, 0.12), C.dirtD);
  belly.position.set(0, 0.08, 0.08);
  bodyG.add(back, belly);

  // Head at the FRONT: big nose, tusks, small eyes
  const headG = new THREE.Group();
  headG.name = 'head';
  const skull = part(cap(0.12, 0.08), C.dirtD);
  skull.position.set(0, 0, 0.06);
  const nose = part(cap(0.06, 0.04), C.dirt);
  nose.position.set(0, -0.02, 0.14);
  for (const x of [-0.06, 0.06]) {
    const tusk = part(cone(0.025, 0.08), C.bone, 0);
    tusk.rotation.x = Math.PI;
    tusk.position.set(x, -0.06, 0.1);
    headG.add(tusk);
  }
  const eyesG = makeEyes([[-0.05, 0.03, 0.14], [0.05, 0.03, 0.14]], C.red);
  headG.add(skull, nose, eyesG);

  // Huge forearms reaching to the ground
  const mkArm = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const upper = part(cap(0.1, 0.18), C.dirt);
    upper.position.y = -0.15;
    const forearm = part(cap(0.09, 0.14), C.dirt);
    forearm.position.set(0, -0.32, 0.04);
    const fist = part(cap(0.11, 0.04), C.dirtD);
    fist.position.set(0, -0.46, 0.06);
    for (const k of [-0.04, 0.04]) {
      const knuckle = part(cap(0.04, 0.02), C.dirt, 0);
      knuckle.position.set(k, -0.5, 0.12);
      g.add(knuckle);
    }
    g.add(upper, forearm, fist);
    return g;
  };

  // Stubby legs
  const mkLeg = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const leg = part(cap(0.08, 0.08), C.dirtD);
    leg.position.y = -0.07;
    const foot = part(cap(0.09, 0.03), C.dirt);
    foot.position.y = -0.15;
    g.add(leg, foot);
    return g;
  };

  // Hunched pose: head low and forward, arms long
  rig.torso.position.set(0, 0.4, -0.05);
  rig.head.position.set(0, 0.55, 0.2);
  rig.armL.position.set(-0.26, 0.6, 0);
  rig.armR.position.set(0.26, 0.6, 0);
  rig.legL.position.set(-0.12, 0.3, -0.05);
  rig.legR.position.set(0.12, 0.3, -0.05);

  rig.armL.add(mkArm('armL'));
  rig.armR.add(mkArm('armR'));
  rig.legL.add(mkLeg('legL'));
  rig.legR.add(mkLeg('legR'));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(bodyG);
  rig.head.add(headG);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.3;
      r.legR.rotation.x = -s * 0.3;
      r.armL.rotation.x = -s * 0.35;
      r.armR.rotation.x = s * 0.35;
      r.torso.rotation.x = 0.12;
    },
    idle: (r, b) => { r.torso.rotation.x = 0.1 + b * 0.03; r.head.rotation.x = -b * 0.02; },
    attack: (r, k) => {
      const d = ease(k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6);
      r.armL.rotation.x = -1.9 * d;
      r.armR.rotation.x = -1.9 * d;
      r.torso.rotation.x = 0.3 * d;
    },
    hit: (r, k) => { r.torso.rotation.x = -0.25 * k; r.head.rotation.x = -0.2 * k; },
    ko: (r, k) => { r.torso.rotation.x = -1.2 * k; r.head.rotation.x = -0.3 * k; r.armL.rotation.x = -0.6 * k; r.armR.rotation.x = -0.6 * k; },
  });
  return makeFigure(root, animator);
}

export function buildEmberSentinel({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';

  // Blocky stone body with glowing lava seams
  const bodyG = new THREE.Group();
  bodyG.name = 'body';
  const torso = part(box(0.34, 0.36, 0.3), C.stone);
  torso.position.y = 0.18;
  for (const x of [-0.11, 0, 0.11]) {
    const seam = part(box(0.02, 0.28, 0.02), C.emberL, 0);
    seam.position.set(x, 0.18, 0.155);
    bodyG.add(seam);
  }
  for (const [x, y, w] of [[-0.08, 0.26, 0.08], [0.06, 0.2, 0.1], [0.02, 0.1, 0.07]]) {
    const crack = part(box(w, 0.02, 0.02), P.ink, 0);
    crack.position.set(x, y, 0.155);
    bodyG.add(crack);
  }
  bodyG.add(torso);

  // Head: rounded stone helmet (not flat box), ember-glow eyes
  const headG = new THREE.Group();
  headG.name = 'head';
  const skull = part(cap(0.14, 0.1), C.stone);
  skull.position.y = 0.12;
  const brow = part(box(0.28, 0.06, 0.06), C.stoneD, 0);
  brow.position.set(0, 0.18, 0.12);
  const eyesG = makeEyes([[-0.06, 0.08, 0.16], [0.06, 0.08, 0.16]], C.glow);
  headG.add(skull, brow, eyesG);

  const mkArm = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const upper = part(box(0.1, 0.16, 0.1), C.stoneD);
    upper.position.y = -0.1;
    const fist = part(box(0.12, 0.1, 0.12), C.stone);
    fist.position.y = -0.24;
    g.add(upper, fist);
    return g;
  };

  const mkLeg = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const limb = part(box(0.11, 0.26, 0.11), C.stoneD);
    limb.position.y = -0.14;
    const foot = part(box(0.14, 0.06, 0.16), C.stone);
    foot.position.y = -0.3;
    g.add(limb, foot);
    return g;
  };

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0.06);
  rig.armL.position.set(-0.24, 0.75, 0);
  rig.armR.position.set(0.24, 0.75, 0);
  rig.legL.position.set(-0.12, 0.45, 0);
  rig.legR.position.set(0.12, 0.45, 0);

  rig.armL.add(mkArm('armL'));
  rig.armR.add(mkArm('armR'));
  rig.legL.add(mkLeg('legL'));
  rig.legR.add(mkLeg('legR'));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(bodyG);
  rig.head.add(headG);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.35;
      r.legR.rotation.x = -s * 0.35;
      r.armL.rotation.x = -s * 0.3;
      r.armR.rotation.x = s * 0.3;
      r.torso.rotation.x = 0.04;
    },
    idle: (r, b) => { r.torso.rotation.x = b * 0.02; r.head.rotation.x = -b * 0.02; },
    attack: (r, k) => {
      const d = ease(k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6);
      r.armL.rotation.x = -1.6 * d;
      r.armR.rotation.x = -1.6 * d;
      r.head.rotation.x = -0.15 * d;
    },
    hit: (r, k) => { r.torso.rotation.x = -0.2 * k; r.head.rotation.x = -0.15 * k; },
    ko: (r, k) => { r.torso.rotation.x = -1.3 * k; r.head.rotation.x = -0.3 * k; r.armL.rotation.x = -0.7 * k; r.armR.rotation.x = -0.7 * k; },
  });
  return makeFigure(root, animator);
}

export function buildHollowWarden({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';

  // Tall armoured torso with glowing core
  const bodyG = new THREE.Group();
  bodyG.name = 'body';
  const torso = part(box(0.38, 0.44, 0.3), C.lavaD);
  torso.position.y = 0.22;
  const cape = part(cap(0.2, 0.32), C.lavaM, 0);
  cape.position.set(0, 0.22, -0.18);
  const chest = part(cap(0.07, 0.03), C.lavaL, 0);
  chest.rotation.x = Math.PI / 2;
  chest.position.set(0, 0.26, 0.16);
  bodyG.add(torso, cape, chest);

  // Horned helm with glowing eyes, head sits ON the shoulders
  const headG = new THREE.Group();
  headG.name = 'head';
  const helm = part(cap(0.16, 0.12), C.lavaD);
  helm.position.y = 0.14;
  const visor = part(box(0.22, 0.08, 0.04), P.ink, 0);
  visor.position.set(0, 0.12, 0.16);
  for (const s of [-1, 1]) {
    const horn = part(cone(0.05, 0.2), C.lavaM);
    horn.position.set(s * 0.17, 0.32, 0);
    horn.rotation.z = s * 0.4;
    headG.add(horn);
  }
  const eyesG = makeEyes([[-0.06, 0.12, 0.2], [0.06, 0.12, 0.2]], C.lavaL);
  headG.add(helm, visor, eyesG);

  // Big weapon: greatsword on the right arm
  const weapon = new THREE.Group();
  weapon.name = 'weapon';
  const blade = part(box(0.06, 0.5, 0.015), C.stone);
  blade.position.set(0, 0.3, 0);
  const guard = part(box(0.14, 0.03, 0.03), C.lavaM, 0);
  guard.position.set(0, 0.05, 0);
  const grip = part(cap(0.025, 0.06), C.lavaD, 0);
  weapon.add(blade, guard, grip);

  const mkArm = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const upper = part(cap(0.08, 0.18), C.lavaD);
    upper.position.y = -0.14;
    const pauldron = part(cap(0.1, 0.04), C.lavaM);
    pauldron.position.y = -0.04;
    const hand = part(cap(0.075, 0.03), C.lavaD);
    hand.position.y = -0.3;
    g.add(upper, pauldron, hand);
    return g;
  };

  const mkLeg = (side) => {
    const g = new THREE.Group();
    g.name = side;
    const limb = part(cap(0.09, 0.4), C.lavaD);
    limb.position.y = -0.25;
    const boot = part(box(0.14, 0.08, 0.2), C.lavaM);
    boot.position.y = -0.5;
    g.add(limb, boot);
    return g;
  };

  // Tall boss: scale up, head on shoulders
  rig.torso.position.set(0, 0.55, 0);
  rig.head.position.set(0, 1.05, 0.02);
  rig.armL.position.set(-0.26, 0.85, 0);
  rig.armR.position.set(0.26, 0.85, 0);
  rig.legL.position.set(-0.14, 0.55, 0);
  rig.legR.position.set(0.14, 0.55, 0);

  rig.armL.add(mkArm('armL'));
  rig.armR.add(mkArm('armR'));
  rig.legL.add(mkLeg('legL'));
  rig.legR.add(mkLeg('legR'));
  rig.armR.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(bodyG);
  rig.head.add(headG);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.4;
      r.legR.rotation.x = -s * 0.4;
      r.armL.rotation.x = -s * 0.3;
      r.armR.rotation.x = s * 0.3;
      r.torso.rotation.x = 0.05;
    },
    idle: (r, b) => { r.torso.rotation.x = b * 0.02; r.head.rotation.x = -b * 0.02; },
    attack: swingAttack,
    hit: (r, k) => { r.torso.rotation.x = -0.2 * k; r.head.rotation.x = -0.15 * k; },
    ko: (r, k) => { r.torso.rotation.x = -1.2 * k; r.head.rotation.x = -0.3 * k; r.armL.rotation.x = -0.6 * k; r.armR.rotation.x = -0.6 * k; },
  });
  return makeFigure(root, animator);
}

export const BEASTS = {
  emberwolf: buildEmberwolf,
  'moss-toad': buildMossToad,
  'ash-wraith': buildAshWraith,
  'bridge-troll': buildBridgeTroll,
  'ember-sentinel': buildEmberSentinel,
  'hollow-warden': buildHollowWarden,
};