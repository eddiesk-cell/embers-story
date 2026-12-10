import * as THREE from 'three';
import {
  buildLeg, buildArm, buildTorso, buildHead, buildSword,
  makeRig, assembleFigure, makeAnimator, makeFigure,
  tint, P, box, part, cyl, cap,
} from './kit.js';

function buildBase({ team }, { clothHex, tabardHex, bootHex, beltHex, helmHex, weapon }, { shorter, robed, armored, hooded, tall, wideTorso, thinLimbs } = {}) {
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
  rig.head.add(buildHead(helmHex, P.skin));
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

  if (hooded) {
    const hood = part(cap(0.16, 0.08), clothHex);
    hood.position.set(0, 0.14, -0.02);
    rig.head.add(hood);
  }

  weapon.name = 'weapon';
  weapon.position.set(0.22, 0.62, 0);
  weapon.rotation.z = -2.2;
  weapon.rotation.x = 0.7;
  weapon.scale.setScalar(1.3);
  root.add(weapon);

  assembleFigure(rig, {}, root);
  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildCompactSoldier({ team } = {}) {
  const cloth = tint(P.cloth[1], team);
  const tabard = tint(P.cloth[0], team);
  const weapon = buildSword(P.ink, P.steel, P.steel);
  weapon.position.set(0, -0.45, 0.2);
  weapon.rotation.z = -0.5;
  weapon.rotation.x = 0.4;
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.steelD,
    helmHex: P.steel, weapon,
  });
}

export function buildCompactCrossbow({ team } = {}) {
  const cloth = tint(0x5a5a3a, team);
  const tabard = tint(0x3a3a2a, team);
  const weapon = buildCrossbow();
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.steelD,
    helmHex: 0x5a4a3a, weapon,
  }, { shorter: true, hooded: true, thinLimbs: true });
}

export function buildCompactWarPriest({ team } = {}) {
  const cloth = tint(0x6a5a4a, team);
  const tabard = tint(P.gold, team);
  const weapon = buildStaff(P.goldL);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.gold,
    helmHex: P.gold, weapon,
  }, { robed: true, shorter: true, wideTorso: true });
}

export function buildCinderKnight({ team } = {}) {
  const cloth = tint(0x4a2a2a, team);
  const tabard = tint(P.steelD, team);
  const weapon = buildSword(P.steelD, P.steel, P.steel);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.steel, beltHex: P.steelD,
    helmHex: 0x3a2a2a, weapon,
  }, { armored: true, hooded: true, tall: true, wideTorso: true, thinLimbs: true });
}

export function buildSisterIlyra({ team } = {}) {
  const cloth = tint(0x8a5a5a, team);
  const tabard = tint(0x5a3a3a, team);
  const weapon = buildStaff(0x8a6a4a);
  return buildBase({ team }, {
    clothHex: cloth, tabardHex: tabard, bootHex: P.ink, beltHex: P.steelD,
    helmHex: 0x6a4a4a, weapon,
  }, { robed: true, shorter: true, thinLimbs: true });
}

function buildCrossbow() {
  const g = new THREE.Group();
  g.name = 'weapon';
  const stock = part(box(0.07, 0.32, 0.04), 0x4a3a2a);
  stock.position.set(0, 0.1, 0);
  const bow = part(box(0.38, 0.04, 0.04), P.steelD);
  bow.position.set(0, 0.2, 0.03);
  const string = part(box(0.015, 0.015, 0.34), P.ink, 0);
  string.position.set(0, 0.2, -0.15);
  g.add(stock, bow, string);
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