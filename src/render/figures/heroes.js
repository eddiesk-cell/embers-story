import * as THREE from 'three';
import {
  buildLeg, buildArm, buildTorso, buildHead, buildSword,
  makeRig, makeAnimator, makeFigure,
  tint, P, box, part, cap, cyl, cone,
} from './kit.js';

function makeArmWithHand(side, clothHex) {
  const arm = buildArm(side, clothHex, P.skin);
  return { group: arm.group, hand: arm.hand };
}

function makeLegWithBoot(clothHex, bootHex) {
  const leg = buildLeg(1, clothHex, bootHex);
  return { group: leg.group, boot: leg.boot };
}

function makeHeadWithFace(helmHex, faceHex) {
  return buildHead(helmHex, faceHex);
}

export function buildAshblade({ team } = {}) {
  const clothHex = tint(P.cloth[1], team);
  const tabardHex = tint(P.cloth[0], team);
  const capeHex = tint(P.cloth[0], team);
  const bootHex = '#6e4a2f';

  const root = new THREE.Group();
  const rig = makeRig();

  rig.torso.name = 'torso';
  rig.head.name = 'head';
  rig.armL.name = 'armL';
  rig.armR.name = 'armR';
  rig.legL.name = 'legL';
  rig.legR.name = 'legR';

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, tabardHex, capeHex));
  rig.head.add(makeHeadWithFace(P.steel, P.skin));

  const armL = makeArmWithHand(-1, clothHex);
  const armR = makeArmWithHand(1, clothHex);
  armL.hand.name = 'handL';
  armR.hand.name = 'handR';
  rig.armL.add(armL.group);
  rig.armR.add(armR.group);
  rig.armL.add(armL.hand);
  rig.armR.add(armR.hand);

  const legL = makeLegWithBoot(clothHex, bootHex);
  const legR = makeLegWithBoot(clothHex, bootHex);
  legL.boot.name = 'bootL';
  legR.boot.name = 'bootR';
  rig.legL.add(legL.group);
  rig.legR.add(legR.group);
  rig.legL.add(legL.boot);
  rig.legR.add(legR.boot);

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.name = 'weapon';
  weapon.position.set(0.22, 0.5, 0.15);
  weapon.rotation.z = -0.4;
  weapon.rotation.x = 0.3;
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildLongshot({ team } = {}) {
  const clothHex = tint('#2d5f4f', team);
  const bootHex = '#4a3a2a';

  const root = new THREE.Group();
  const rig = makeRig();

  rig.torso.name = 'torso';
  rig.head.name = 'head';
  rig.armL.name = 'armL';
  rig.armR.name = 'armR';
  rig.legL.name = 'legL';
  rig.legR.name = 'legR';

  rig.torso.position.set(0, 0.42, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.24, 0.72, 0);
  rig.armR.position.set(0.24, 0.72, 0);
  rig.legL.position.set(-0.1, 0.42, 0);
  rig.legR.position.set(0.1, 0.42, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, null, null));
  rig.head.add(makeHeadWithFace(P.ink, P.skin));

  const hood = part(cap(0.16, 0.1), clothHex);
  hood.position.y = 0.12;
  const hoodPoint = part(cone(0.12, 0.12), clothHex);
  hoodPoint.position.y = 0.22;
  rig.head.add(hood, hoodPoint);

  const armL = makeArmWithHand(-1, clothHex);
  const armR = makeArmWithHand(1, clothHex);
  armL.hand.name = 'handL';
  armR.hand.name = 'handR';
  rig.armL.add(armL.group);
  rig.armR.add(armR.group);
  rig.armL.add(armL.hand);
  rig.armR.add(armR.hand);

  const legL = makeLegWithBoot(clothHex, bootHex);
  const legR = makeLegWithBoot(clothHex, bootHex);
  legL.boot.name = 'bootL';
  legR.boot.name = 'bootR';
  rig.legL.add(legL.group);
  rig.legR.add(legR.group);
  rig.legL.add(legL.boot);
  rig.legR.add(legR.boot);

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.name = 'weapon';
  weapon.position.set(0.24, 0.45, 0.12);
  weapon.rotation.z = -0.5;
  weapon.rotation.x = 0.2;
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildHearthkeeper({ team } = {}) {
  const clothHex = tint('#8a7a5a', team);
  const bootHex = '#3a3a3a';

  const root = new THREE.Group();
  const rig = makeRig();

  rig.torso.name = 'torso';
  rig.head.name = 'head';
  rig.armL.name = 'armL';
  rig.armR.name = 'armR';
  rig.legL.name = 'legL';
  rig.legR.name = 'legR';

  rig.torso.position.set(0, 0.48, 0);
  rig.head.position.set(0, 0.88, 0);
  rig.armL.position.set(-0.24, 0.78, 0);
  rig.armR.position.set(0.24, 0.78, 0);
  rig.legL.position.set(-0.12, 0.48, 0);
  rig.legR.position.set(0.12, 0.48, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, '#6a6a5a', null));
  rig.head.add(makeHeadWithFace(P.ink, P.skin));

  const hair = part(cap(0.15, 0.1), '#8a6a4a');
  hair.position.y = 0.14;
  rig.head.add(hair);

  const armL = makeArmWithHand(-1, clothHex);
  const armR = makeArmWithHand(1, clothHex);
  armL.hand.name = 'handL';
  armR.hand.name = 'handR';
  rig.armL.add(armL.group);
  rig.armR.add(armR.group);
  rig.armL.add(armL.hand);
  rig.armR.add(armR.hand);

  const legL = makeLegWithBoot(clothHex, bootHex);
  const legR = makeLegWithBoot(clothHex, bootHex);
  legL.boot.name = 'bootL';
  legR.boot.name = 'bootR';
  rig.legL.add(legL.group);
  rig.legR.add(legR.group);
  rig.legL.add(legL.boot);
  rig.legR.add(legR.boot);

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.name = 'weapon';
  weapon.position.set(0.24, 0.52, 0.12);
  weapon.rotation.z = -0.6;
  weapon.rotation.x = 0.25;
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildEmberwright({ team } = {}) {
  const clothHex = tint('#6a4a7a', team);
  const bootHex = '#4a3a4a';

  const root = new THREE.Group();
  const rig = makeRig();

  rig.torso.name = 'torso';
  rig.head.name = 'head';
  rig.armL.name = 'armL';
  rig.armR.name = 'armR';
  rig.legL.name = 'legL';
  rig.legR.name = 'legR';

  rig.torso.position.set(0, 0.44, 0);
  rig.head.position.set(0, 0.84, 0);
  rig.armL.position.set(-0.20, 0.74, 0);
  rig.armR.position.set(0.20, 0.74, 0);
  rig.legL.position.set(-0.11, 0.44, 0);
  rig.legR.position.set(0.11, 0.44, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, '#5a3a6a', null));
  rig.head.add(makeHeadWithFace(P.ink, P.skin));

  const hat = part(cone(0.2, 0.24), clothHex);
  hat.position.y = 0.24;
  const brim = part(cyl(0.22, 0.22, 0.03), '#5a3a6a', 0);
  brim.position.y = 0.14;
  rig.head.add(hat, brim);

  const armL = makeArmWithHand(-1, clothHex);
  const armR = makeArmWithHand(1, clothHex);
  armL.hand.name = 'handL';
  armR.hand.name = 'handR';
  rig.armL.add(armL.group);
  rig.armR.add(armR.group);
  rig.armL.add(armL.hand);
  rig.armR.add(armR.hand);

  const legL = makeLegWithBoot(clothHex, bootHex);
  const legR = makeLegWithBoot(clothHex, bootHex);
  legL.boot.name = 'bootL';
  legR.boot.name = 'bootR';
  rig.legL.add(legL.group);
  rig.legR.add(legR.group);
  rig.legL.add(legL.boot);
  rig.legR.add(legR.boot);

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.name = 'weapon';
  weapon.position.set(0.2, 0.5, 0.14);
  weapon.rotation.z = -0.35;
  weapon.rotation.x = 0.35;
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildSilkcut({ team } = {}) {
  const clothHex = tint('#4a3a4a', team);
  const bootHex = '#2a2a2a';

  const root = new THREE.Group();
  const rig = makeRig();

  rig.torso.name = 'torso';
  rig.head.name = 'head';
  rig.armL.name = 'armL';
  rig.armR.name = 'armR';
  rig.legL.name = 'legL';
  rig.legR.name = 'legR';

  rig.torso.position.set(0, 0.46, 0);
  rig.head.position.set(0, 0.86, 0);
  rig.armL.position.set(-0.23, 0.76, 0);
  rig.armR.position.set(0.23, 0.76, 0);
  rig.legL.position.set(-0.1, 0.46, 0);
  rig.legR.position.set(0.1, 0.46, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, '#3a2a3a', null));
  rig.head.add(makeHeadWithFace(P.ink, P.skin));

  const mask = part(box(0.18, 0.08, 0.06), '#1a1a1a', 0);
  mask.position.set(0, 0.07, 0.13);
  rig.head.add(mask);

  const armL = makeArmWithHand(-1, clothHex);
  const armR = makeArmWithHand(1, clothHex);
  armL.hand.name = 'handL';
  armR.hand.name = 'handR';
  rig.armL.add(armL.group);
  rig.armR.add(armR.group);
  rig.armL.add(armL.hand);
  rig.armR.add(armR.hand);

  const legL = makeLegWithBoot(clothHex, bootHex);
  const legR = makeLegWithBoot(clothHex, bootHex);
  legL.boot.name = 'bootL';
  legR.boot.name = 'bootR';
  rig.legL.add(legL.group);
  rig.legR.add(legR.group);
  rig.legL.add(legL.boot);
  rig.legR.add(legR.boot);

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.name = 'weapon';
  weapon.position.set(0.23, 0.5, 0.13);
  weapon.rotation.z = -0.45;
  weapon.rotation.x = 0.28;
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export const HEROES = {
  ashblade: buildAshblade,
  longshot: buildLongshot,
  hearthkeeper: buildHearthkeeper,
  emberwright: buildEmberwright,
  silkcut: buildSilkcut,
};