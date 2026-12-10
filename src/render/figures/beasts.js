// p7-figure-beasts: chibi monster figures built from kit parts.
import * as THREE from 'three';
import { P, part, box, cap, cyl, cone, makeRig, makeAnimator, makeFigure } from './kit.js';

const C = {
  wolf: P.steel, wolfD: P.ink, wolfM: '#4c4458', ember: '#c23c14', emberL: '#ffa02e', glow: '#ffd766',
  moss: '#41634a', mossD: '#2a4430', mossL: '#6a8a62', water: '#6ab4d0',
  stone: P.steel, stoneD: P.steelD,
  dirt: '#6a5038', dirtD: '#4a3428', red: '#b03030',
  lavaD: '#5a1408', lavaM: '#c23c14', lavaL: '#ffa02e',
};

const ease = (x) => x * x * (3 - 2 * x);

// Chibi rig positions. scale scales height; spread widens limbs; crouch lowers them.
function chibi(o = {}) {
  const s = o.s ?? 1, spread = o.spread ?? 1, crouch = o.crouch ?? 0;
  return {
    torso: [0, 0.45 * s, 0],
    head: [0, 0.83 * s - crouch, 0],
    armL: [-0.22 * spread, 0.75 * s - crouch, 0],
    armR: [0.22 * spread, 0.75 * s - crouch, 0],
    legL: [-0.1 * spread, 0.45 * s - crouch, 0],
    legR: [0.1 * spread, 0.45 * s - crouch, 0],
  };
}

function poseOf(rig, root, anims, { walk, attack, hit, ko, idle } = {}) {
  let anim = 'idle', t = 0;
  const BASE = new Map();
  Object.values(rig).forEach((r) => BASE.set(r, { p: r.position.clone(), r: r.rotation.clone() }));
  const reset = () => BASE.forEach((b, r) => { r.position.copy(b.p); r.rotation.copy(b.r); });
  const lerp = (a, b, k) => a + (b - a) * k;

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

// Four-legged body: walk = diagonal gait on all four legs.
function walkQuadruped(rig, s, a) {
  rig.legL.rotation.x = s * (a.amp ?? 0.5);
  rig.legR.rotation.x = -s * (a.amp ?? 0.5);
  rig.armL.rotation.x = -s * (a.amp ?? 0.5);
  rig.armR.rotation.x = s * (a.amp ?? 0.5);
  rig.torso.rotation.x = a.lean ?? 0.05;
}

function swingAttack(rig, k) {
  const swing = k < 0.35 ? -k * 2.2 : -0.77 + (1.4 + 0.77) * ease((k - 0.35) / 0.65);
  rig.armR.rotation.x = swing;
  rig.torso.rotation.y = -swing * 0.25;
}

const FLOOR = 0;

export function buildEmberwolf({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';
  const at = chibi({ s: 0.82, spread: 1.5, crouch: 0.2 });
  Object.entries(at).forEach(([k, v]) => rig[k].position.set(...v));

  // low-slung arched back, ember spots along the spine
  const body = part(cap(0.13, 0.3), C.wolf);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.1;
  const hump = part(cap(0.1, 0.1), C.wolfM);
  hump.position.set(0, 0.18, -0.04);
  for (let i = 0; i < 4; i++) {
    const spot = part(cap(0.035, 0.01), i % 2 ? C.ember : C.emberL, 0);
    spot.rotation.x = Math.PI / 2;
    spot.position.set(-0.14 + i * 0.09, 0.2, 0.02);
    rig.torso.add(spot);
  }

  // head: pointed snout, two ears, ember-glow eyes
  const skull = part(cap(0.1, 0.08), C.wolf);
  const snout = part(cone(0.05, 0.14), C.wolfM);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.01, 0.12);
  for (const x of [-0.06, 0.06]) {
    const ear = part(cone(0.035, 0.08), C.wolfD);
    ear.position.set(x, 0.13, -0.02);
    ear.rotation.x = -0.2;
    rig.head.add(ear);
    const eye = part(cap(0.022, 0.01), C.glow, 0);
    eye.position.set(x, 0.03, 0.09);
    rig.head.add(eye);
  }
  rig.head.add(skull, snout);

  // bushy tail swept up
  const tail = part(cap(0.045, 0.1), C.wolfM);
  tail.position.set(0, 0.2, -0.16);
  tail.rotation.x = -0.9;
  const tailTip = part(cap(0.05, 0.02), C.wolf, 0);
  tailTip.position.set(0, 0.06, -0.03);
  tail.add(tailTip);

  // four legs: front pair on armL/armR, rear pair on legL/legR
  const leg = (front) => {
    const g = new THREE.Group();
    const upper = part(cap(0.05, 0.25), C.wolf);
    upper.position.y = -0.02;
    const paw = part(cap(0.06, 0.02), C.wolfD);
    paw.position.y = -0.16;
    const claw = part(cone(0.02, 0.05), C.bone ?? '#d8ccb4', 0);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(0, -0.18, 0.06);
    g.add(upper, paw, claw);
    g.name = front ? 'front-leg' : 'rear-leg';
    return g;
  };
  rig.armL.add(leg(true));
  rig.armR.add(leg(false));
  rig.legL.add(leg(true));
  rig.legR.add(leg(false));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(body, hump, tail);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: walkQuadruped,
    idle: (r, b) => { r.torso.rotation.x = b * 0.02; r.head.rotation.x = -b * 0.02; r.armL.rotation.x = b * 0.05; r.armR.rotation.x = -b * 0.05; },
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
  const at = chibi({ s: 0.9, spread: 1.4, crouch: 0.12 });
  Object.entries(at).forEach(([k, v]) => rig[k].position.set(...v));

  // squat round body with moss speckles and a wide mouth line
  const body = part(cap(0.22, 0.1), C.moss);
  body.position.y = 0.12;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3;
    const speck = part(cap(0.03, 0.01), i % 2 ? C.mossD : C.mossL, 0);
    speck.rotation.x = Math.PI / 2;
    speck.position.set(Math.cos(a) * 0.18, 0.14 + Math.sin(a) * 0.08, 0.14);
    rig.torso.add(speck);
  }

  // wide mouth
  const mouth = part(box(0.26, 0.03, 0.03), C.mossD, 0);
  mouth.position.set(0, 0.02, 0.19);
  rig.torso.add(mouth);

  // head is the bulging-eye cap: eyes on top, water-light pupils
  const skull = part(cap(0.16, 0.08), C.moss);
  skull.position.y = 0.1;
  rig.head.add(skull);
  for (const x of [-0.08, 0.08]) {
    const dome = part(cap(0.055, 0.02), C.mossL);
    dome.position.set(x, 0.2, 0.03);
    const pupil = part(cap(0.025, 0.01), C.water, 0);
    pupil.position.set(x, 0.24, 0.05);
    rig.head.add(dome, pupil);
  }

  // short stubby legs and forearms
  const stub = (hex, r) => {
    const g = new THREE.Group();
    const limb = part(cap(r, 0.06), hex);
    limb.position.y = -0.06;
    const foot = part(cap(0.07, 0.02), C.mossD);
    foot.position.y = -0.13;
    g.add(limb, foot);
    return g;
  };
  rig.legL.add(stub(C.moss, 0.06));
  rig.legR.add(stub(C.moss, 0.06));
  rig.armL.add(stub(C.moss, 0.05));
  rig.armR.add(stub(C.moss, 0.05));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(body);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    // hop: both legs push together, body rises
    walk: (r, s) => {
      const hop = Math.abs(Math.sin(t0(s)));
      r.legL.rotation.x = -0.3 * hop;
      r.legR.rotation.x = -0.3 * hop;
      r.armL.rotation.x = -0.5 * hop;
      r.armR.rotation.x = -0.5 * hop;
      r.torso.position.y += hop * 0.05;
      r.torso.rotation.x = -0.1 * hop;
    },
    idle: (r, b) => { r.torso.scale.setScalar(1 + b * 0.03); },
    attack: (r, k) => {
      // tongue lash: head lunges forward
      r.head.position.z = 0.3 * ease(k < 0.5 ? k / 0.5 : 1 - (k - 0.5) / 0.5);
      r.head.rotation.x = -0.2 * k;
      r.torso.rotation.x = 0.12 * k;
    },
    hit: (r, k) => { r.torso.rotation.x = -0.3 * k; r.head.rotation.x = -0.25 * k; },
    ko: (r, k) => { r.torso.rotation.x = -1.4 * k; r.head.rotation.x = -0.3 * k; },
  });
  return makeFigure(root, animator);
}

function t0(s) { return s; }

export function buildAshWraith({ team } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();
  rig.torso.name = 'torso'; rig.head.name = 'head';
  rig.armL.name = 'armL'; rig.armR.name = 'armR';
  rig.legL.name = 'legL'; rig.legR.name = 'legR';
  Object.entries(chibi({ s: 0.95 })).forEach(([k, v]) => rig[k].position.set(...v));

  // floating hooded robe: cone tapering to a ragged hem
  const robe = part(cone(0.24, 0.5), C.stone);
  robe.rotation.x = Math.PI;
  robe.position.y = 0.18;
  const hood = part(cap(0.13, 0.1), C.stone);
  hood.position.y = 0.06;
  const dark = part(cap(0.1, 0.04), P.ink, 0);
  dark.position.set(0, 0.04, 0.07);
  for (const x of [-0.05, 0.05]) {
    const eye = part(cap(0.025, 0.01), C.water, 0);
    eye.position.set(x, 0.05, 0.13);
    rig.head.add(eye);
  }
  // wisps at the hem (these are the "feet")
  for (let i = 0; i < 4; i++) {
    const w = part(cone(0.04, 0.1), C.stoneD);
    w.rotation.x = Math.PI;
    w.position.set(-0.09 + i * 0.06, -0.22, 0);
    rig.legL.add(i < 2 ? w.clone() : w);
    if (i < 2) rig.legL.add(w);
  }

  const sleeve = (side) => {
    const g = new THREE.Group();
    const arm = part(cap(0.055, 0.14), C.stone);
    arm.position.y = -0.12;
    const cuff = part(cap(0.075, 0.02), C.stoneD);
    cuff.position.y = -0.2;
    const hand = part(cap(0.05, 0.02), C.stoneD);
    hand.position.y = -0.25;
    g.add(arm, cuff, hand);
    g.name = side;
    return g;
  };
  rig.armL.add(sleeve('armL'));
  rig.armR.add(sleeve('armR'));

  // feet point: the hem wisps double as the leg groups
  rig.legL.add(part(cap(0.05, 0.3), C.stoneD));
  rig.legR.add(part(cap(0.05, 0.3), C.stoneD));
  rig.legL.children.at(-1).position.set(0, -0.22, 0);
  rig.legR.children.at(-1).position.set(0, -0.22, 0);

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(robe, hood, dark);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    // drifts: slow hover sway instead of a step
    walk: (r, s) => {
      r.torso.position.y += Math.abs(s) * 0.03;
      r.torso.rotation.z = s * 0.1;
      r.armL.rotation.x = s * 0.2;
      r.armR.rotation.x = -s * 0.2;
      r.legL.rotation.z = s * 0.08;
      r.legR.rotation.z = -s * 0.08;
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
  Object.entries(chibi({ s: 1.5, spread: 1.3, crouch: 0.35 })).forEach(([k, v]) => rig[k].position.set(...v));

  // huge hunched back
  const back = part(cap(0.26, 0.22), C.dirt);
  back.position.set(0, 0.2, -0.05);
  const belly = part(cap(0.2, 0.14), C.dirtD);
  belly.position.set(0, 0.05, 0.08);

  // small head tucked low between the shoulders
  const skull = part(cap(0.1, 0.06), C.dirtD);
  for (const x of [-0.05, 0.05]) {
    const eye = part(cap(0.025, 0.01), C.red, 0);
    eye.position.set(x, 0.02, 0.09);
    rig.head.add(eye);
  }
  rig.head.add(skull);

  // huge forearms reaching to the ground, knuckles at floor level
  const arm = (side) => {
    const g = new THREE.Group();
    const upper = part(cap(0.09, 0.16), C.dirt);
    upper.position.y = -0.14;
    const forearm = part(cap(0.08, 0.12), C.dirt);
    forearm.position.set(0, -0.3, 0.04);
    const fist = part(cap(0.1, 0.04), C.dirtD);
    fist.position.set(0, -0.44, 0.06);
    for (const k of [-0.04, 0.04]) {
      const knuckle = part(cap(0.035, 0.02), C.dirt, 0);
      knuckle.position.set(k, -0.48, 0.12);
      g.add(knuckle);
    }
    g.add(upper, forearm, fist);
    g.name = side;
    return g;
  };
  rig.armL.add(arm('armL'));
  rig.armR.add(arm('armR'));

  const stub = (side) => {
    const g = new THREE.Group();
    const leg = part(cap(0.08, 0.1), C.dirtD);
    leg.position.y = -0.08;
    const foot = part(cap(0.09, 0.03), C.dirt);
    foot.position.y = -0.17;
    g.add(leg, foot);
    g.name = side;
    return g;
  };
  rig.legL.add(stub('legL'));
  rig.legR.add(stub('legR'));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(back, belly);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.3;
      r.legR.rotation.x = -s * 0.3;
      r.armL.rotation.x = -s * 0.35;
      r.armR.rotation.x = s * 0.35;
      r.torso.rotation.x = 0.12;
      r.torso.position.y += Math.abs(s) * 0.03;
    },
    idle: (r, b) => { r.torso.rotation.x = 0.1 + b * 0.03; r.head.rotation.x = -b * 0.02; },
    // ground slam: both fists come down together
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
  Object.entries(chibi({ s: 1.05, spread: 1.2 })).forEach(([k, v]) => rig[k].position.set(...v));

  // blocky stone body with glowing lava seams and ink cracks
  const body = part(box(0.34, 0.34, 0.3), C.stone);
  body.position.y = 0.16;
  for (const x of [-0.11, 0, 0.11]) {
    const seam = part(box(0.02, 0.26, 0.02), C.emberL, 0);
    seam.position.set(x, 0.16, 0.155);
    rig.torso.add(seam);
  }
  for (const [x, y, w] of [[-0.08, 0.24, 0.08], [0.06, 0.18, 0.1], [0.02, 0.08, 0.07]]) {
    const crack = part(box(w, 0.02, 0.02), P.ink, 0);
    crack.position.set(x, y, 0.155);
    rig.torso.add(crack);
  }

  // blocky head, ember-glow eyes
  const skull = part(box(0.26, 0.24, 0.22), C.stone);
  const brow = part(box(0.3, 0.05, 0.04), C.stoneD, 0);
  brow.position.set(0, 0.13, 0.11);
  for (const x of [-0.06, 0.06]) {
    const eye = part(cap(0.025, 0.01), C.glow, 0);
    eye.position.set(x, 0.04, 0.13);
    rig.head.add(eye);
  }
  rig.head.add(skull, brow);

  const arm = (side) => {
    const g = new THREE.Group();
    const upper = part(box(0.1, 0.16, 0.1), C.stoneD);
    upper.position.y = -0.1;
    const fist = part(box(0.12, 0.1, 0.12), C.stone);
    fist.position.y = -0.24;
    g.add(upper, fist);
    g.name = side;
    return g;
  };
  rig.armL.add(arm('armL'));
  rig.armR.add(arm('armR'));

  const leg = (side) => {
    const g = new THREE.Group();
    const limb = part(box(0.11, 0.26, 0.11), C.stoneD);
    limb.position.y = -0.14;
    const foot = part(box(0.14, 0.06, 0.16), C.stone);
    foot.position.y = -0.3;
    g.add(limb, foot);
    g.name = side;
    return g;
  };
  rig.legL.add(leg('legL'));
  rig.legR.add(leg('legR'));

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(body);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.35;
      r.legR.rotation.x = -s * 0.35;
      r.armL.rotation.x = -s * 0.3;
      r.armR.rotation.x = s * 0.3;
      r.torso.rotation.x = 0.04;
    },
    idle: (r, b) => { r.torso.rotation.x = b * 0.02; r.head.rotation.x = -b * 0.02; },
    // emberflare: raises both fists, then brings them down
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
  Object.entries(chibi({ s: 1.7, spread: 1.25 })).forEach(([k, v]) => rig[k].position.set(...v));

  // tall armoured torso with a torn cape and glowing visor
  const torso = part(box(0.36, 0.4, 0.28), C.lavaD);
  torso.position.y = 0.2;
  const cape = part(cap(0.19, 0.3), C.lavaM, 0);
  cape.position.set(0, 0.2, -0.16);
  const chest = part(cap(0.06, 0.02), C.lavaL, 0);
  chest.rotation.x = Math.PI / 2;
  chest.position.set(0, 0.22, 0.15);

  // horned helm: tall helmet, horns, glowing visor
  const helm = part(box(0.3, 0.3, 0.26), C.lavaD);
  helm.position.y = 0.1;
  const visor = part(box(0.2, 0.07, 0.03), P.ink, 0);
  visor.position.set(0, 0.1, 0.14);
  for (const x of [-0.05, 0.05]) {
    const eye = part(cap(0.025, 0.01), C.lavaL, 0);
    eye.position.set(x, 0.1, 0.16);
    rig.head.add(eye);
  }
  for (const s of [-1, 1]) {
    const horn = part(cone(0.045, 0.18), C.lavaM);
    horn.position.set(s * 0.15, 0.28, 0);
    horn.rotation.z = s * 0.4;
    rig.head.add(horn);
    const crown = part(box(0.02, 0.08, 0.02), C.glow, 0);
    crown.position.set(s * 0.13, 0.26, 0.12);
    rig.head.add(crown);
  }
  rig.head.add(helm, visor);

  const arm = (side) => {
    const g = new THREE.Group();
    const upper = part(cap(0.075, 0.16), C.lavaD);
    upper.position.y = -0.13;
    const pauldron = part(cap(0.09, 0.03), C.lavaM);
    pauldron.position.y = -0.04;
    const hand = part(cap(0.07, 0.03), C.lavaD);
    hand.position.y = -0.28;
    g.add(upper, pauldron, hand);
    g.name = side;
    return g;
  };
  rig.armL.add(arm('armL'));
  rig.armR.add(arm('armR'));

  const leg = (side) => {
    const g = new THREE.Group();
    const limb = part(cap(0.08, 0.5), C.lavaD);
    limb.position.y = -0.3;
    const boot = part(box(0.13, 0.08, 0.18), C.lavaM);
    boot.position.y = -0.6;
    g.add(limb, boot);
    g.name = side;
    return g;
  };
  rig.legL.add(leg('legL'));
  rig.legR.add(leg('legR'));

  // shield on the left arm
  const shield = new THREE.Group();
  shield.name = 'shield';
  const plate = part(box(0.04, 0.3, 0.24), C.lavaM);
  const boss = part(cap(0.05, 0.02), C.lavaL, 0);
  boss.rotation.z = Math.PI / 2;
  boss.position.x = -0.03;
  shield.add(plate, boss);
  shield.position.set(-0.06, -0.28, 0.02);
  rig.armL.add(shield);

  Object.values(rig).forEach((r) => root.add(r));
  rig.torso.add(torso, cape, chest);

  const animator = poseOf(rig, root, { idle: 1, walk: 1, attack: 1, hit: 1, ko: 1 }, {
    walk: (r, s) => {
      r.legL.rotation.x = s * 0.4;
      r.legR.rotation.x = -s * 0.4;
      r.armL.rotation.x = -s * 0.3;
      r.armR.rotation.x = s * 0.3;
      r.torso.rotation.x = 0.05;
    },
    idle: (r, b) => { r.torso.rotation.x = b * 0.02; r.head.rotation.x = -b * 0.02; },
    // shield bash / emberflare: right arm swings, cape and horns lead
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