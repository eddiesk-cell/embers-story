import * as THREE from 'three';
import {
  buildLeg, buildArm, buildTorso, buildHead, buildSword,
  makeRig, assembleFigure, makeAnimator, makeFigure, gripWeapon,
  tint, P, box, part, cyl, cap, cone,
} from './kit.js';

function buildBase({ team }, { clothHex, tabardHex, bootHex, beltHex, helmHex, weapon, shield, visorHex, weaponKind }, { shorter, robed, armored, hooded, tall, wideTorso, thinLimbs, veiled, kettle, twoHanded } = {}) {
  const root = new THREE.Group();
  const rig = makeRig();

  const legL = buildLeg(-1, clothHex, bootHex);
  const legR = buildLeg(1, clothHex, bootHex);
  const armL = buildArm(-1, clothHex, P.skin);
  const armR = buildArm(1, clothHex, P.skin);

  rig.torso.name = 'torso';
  rig.head.name = 'head';
  rig.armL.name = 'armL';
  rig.armR.name = 'armR';
  rig.legL.name = 'legL';
  rig.legR.name = 'legR';

  rig.torso.add(buildTorso(clothHex, beltHex, tabardHex, null));
  rig.head.add(buildHead(P.skin, P.skin, { helmHex }));
  rig.armL.add(armL.group);
  rig.armR.add(armR.group);
  rig.legL.add(legL.group);
  rig.legR.add(legR.group);

  legL.boot.name = 'bootL';
  legR.boot.name = 'bootR';
  armL.hand.name = 'handL';
  armR.hand.name = 'handR';
  rig.legL.add(legL.boot);
  rig.legR.add(legR.boot);
  rig.armL.add(armL.hand);
  rig.armR.add(armR.hand);

  if (tall) {
    rig.torso.position.y = 0.55;
    rig.head.position.y = 0.93;
  } else if (shorter) {
    rig.torso.scale.set(0.9, 0.8, 0.9);
    rig.torso.position.y = 0.40;
    rig.head.position.y = 0.73;
  }

  if (wideTorso) {
    rig.torso.scale.x = 1.3;
    rig.torso.scale.z = 1.3;
  }

  if (thinLimbs) {
    rig.armL.scale.set(0.7, 1.0, 0.7);
    rig.armR.scale.set(0.7, 1.0, 0.7);
    rig.legL.scale.set(0.7, 1.0, 0.7);
    rig.legR.scale.set(0.7, 1.0, 0.7);
  }

  if (armored) {
    const armor = part(box(0.32, 0.42, 0.18), beltHex);
    armor.position.set(0, 0, 0.02);
    rig.torso.add(armor);
  } else if (robed) {
    const robe = part(box(0.28, 0.58, 0.16), clothHex);
    robe.position.set(0, -0.1, 0);
    rig.torso.add(robe);
  }

  if (kettle) {
    const brim = part(cyl(0.22, 0.22, 0.02), helmHex);
    brim.position.set(0, 0.14, 0);
    rig.head.add(brim);
    const crown = part(cyl(0.14, 0.14, 0.16), helmHex);
    crown.position.set(0, 0.22, 0);
    rig.head.add(crown);
  } else if (hooded) {
    const hood = part(cap(0.16, 0.08), clothHex);
    hood.position.set(0, 0.14, -0.02);
    rig.head.add(hood);
  }

  if (veiled) {
    const veil = part(cap(0.18, 0.12), clothHex);
    veil.position.set(0, 0.12, -0.04);
    rig.head.add(veil);
  }

  if (visorHex) {
    const visor = part(box(0.24, 0.03, 0.02), visorHex);
    visor.position.set(0, 0.06, 0.12);
    rig.head.add(visor);
  }

  if (shield) {
    shield.name = 'shield';
    shield.position.set(-0.22, 0.62, 0);
    shield.rotation.z = 2.2;
    shield.rotation.x = 0.7;
    shield.scale.setScalar(1.0);
    root.add(shield);
  }

  assembleFigure(rig, {}, root);
  Object.values(rig).forEach((r) => root.add(r));
  const kind = weaponKind || 'up';
  if (twoHanded) gripWeapon(armL.hand, weapon, kind);
  else gripWeapon(armR.hand, weapon, kind);

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildCompactSoldier({ team } = {}) {
  const cloth = tint(0x4a4a4a, team);
  const tabard = tint(0x8a3a3a, team);
  const weapon = buildSpear(0x6a6a6a, 0x8a8a8a);
  const shield = buildRoundShield(0x6a6a6a, 0x4a4a4a);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: 0x5a5a5a,
    helmHex: 0x7a7a7a, weapon, shield,
  }, { kettle: true, twoHanded: true });
}

export function buildCompactCrossbow({ team } = {}) {
  const cloth = tint(0x5a5a3a, team);
  const tabard = tint(0x3a3a2a, team);
  const weapon = buildCrossbow();
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.steelD,
    helmHex: 0x5a4a3a, weapon, weaponKind: 'forward',
  }, { shorter: true, hooded: true, thinLimbs: true, twoHanded: true });
}

export function buildCompactWarPriest({ team } = {}) {
  const cloth = tint(0x6a5a4a, team);
  const tabard = tint(P.gold, team);
  const weapon = buildStaff(P.goldL);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.gold,
    helmHex: P.gold, weapon, weaponKind: 'down',
  }, { robed: true, shorter: true, wideTorso: true });
}

export function buildCinderKnight({ team } = {}) {
  const cloth = tint(0x4a2a2a, team);
  const tabard = tint(P.steelD, team);
  const weapon = buildSword(P.steelD, P.steel, P.steel);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.steel, beltHex: P.steelD,
    helmHex: 0x3a2a2a, weapon, visorHex: 0xff6a00,
  }, { armored: true, hooded: true, tall: true, wideTorso: true, thinLimbs: true });
}

export function buildSisterIlyra({ team } = {}) {
  const cloth = tint(0x8a5a5a, team);
  const tabard = tint(0x5a3a3a, team);
  const weapon = buildThinStaff(0x8a6a4a, 0x6a5a4a);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.steelD,
    helmHex: 0x6a4a4a, weapon,
  }, { robed: true, shorter: true, thinLimbs: true, veiled: true });
}

function buildCrossbow() {
  const g = new THREE.Group();
  g.name = 'weapon';
  const wood = 0x4a3a2a, woodD = 0x33261a, steel = P.steel, steelD = P.steelD;
  // wooden stock, running up the arm so both hands hold it
  const stock = part(box(0.07, 0.50, 0.07), wood);
  stock.position.set(0, 0.24, 0);
  const grip = part(box(0.06, 0.12, 0.06), woodD);
  grip.position.set(0, 0.03, -0.05);
  // curved limbs crosswise at the front end, each built from segments
  const limb = (s) => {
    const l = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const seg = part(box(0.12, 0.05, 0.045), i === 2 ? woodD : steel);
      seg.position.set(s * (0.08 + i * 0.10), 0.42 - i * 0.03, 0.01);
      seg.rotation.z = -s * 0.3;
      l.add(seg);
    }
    return l;
  };
  const limbL = limb(-1), limbR = limb(1);
  // string drawn back, plus the bolt lying on top of the stock
  const string = part(box(0.34, 0.025, 0.025), P.ink, 0);
  string.position.set(0, 0.36, -0.03);
  const bolt = part(box(0.03, 0.36, 0.03), 0x8a7a5a, 0);
  bolt.position.set(0, 0.28, 0.06);
  const boltTip = part(cone(0.035, 0.08), steel);
  boltTip.position.set(0, 0.49, 0.06);
  const latch = part(box(0.06, 0.06, 0.06), steelD);
  latch.position.set(0, 0.36, 0.03);
  g.add(stock, grip, limbL, limbR, string, bolt, boltTip, latch);
  return g;
}

function buildSpear(shaftHex, headHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const shaft = part(cyl(0.025, 0.025, 0.70), shaftHex);
  shaft.position.set(0, 0.35, 0);
  const head = part(cone(0.04, 0.10, 6), headHex);
  head.position.set(0, 0.75, 0);
  g.add(shaft, head);
  return g;
}

function buildRoundShield(centerHex, rimHex) {
  const g = new THREE.Group();
  g.name = 'shield';
  const disc = part(cyl(0.18, 0.18, 0.04), centerHex);
  disc.rotation.x = Math.PI / 2;
  const rim = part(cyl(0.20, 0.20, 0.02), rimHex);
  rim.rotation.x = Math.PI / 2;
  rim.position.z = -0.02;
  g.add(disc, rim);
  return g;
}

function buildThinStaff(gemHex, shaftHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const shaft = part(cyl(0.02, 0.02, 0.48), shaftHex);
  shaft.position.set(0, 0.24, 0);
  const ring = part(cyl(0.08, 0.08, 0.02), gemHex);
  ring.position.set(0, 0.48, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(shaft, ring);
  return g;
}

function buildStaff(gemHex) {
  const g = new THREE.Group();
  g.name = 'weapon';
  const shaft = part(cyl(0.025, 0.025, 0.46), 0x6a4a3a);
  shaft.position.set(0, 0.22, 0);
  const gem = part(cap(0.06, 0.02), gemHex);
  gem.position.set(0, 0.47, 0);
  g.add(shaft, gem);
  return g;
}

export const FOES = {
  'compact-soldier': buildCompactSoldier,
  'compact-crossbow': buildCompactCrossbow,
  'compact-war-priest': buildCompactWarPriest,
  'cinder-knight': buildCinderKnight,
  'sister-ilyra': buildSisterIlyra,
};