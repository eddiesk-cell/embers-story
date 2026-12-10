// p7-figure-heroes: chibi heroes using shared kit parts.
import * as THREE from 'three';
import {
  buildLeg, buildArm, buildTorso, buildHead, buildSword,
  makeRig, assembleFigure, makeAnimator, makeFigure,
  tint, P, box, part, cap, cyl, cone,
} from './kit.js';

export function buildAshblade({ team } = {}) {
  const clothHex = tint(P.cloth[1], team);
  const tabardHex = tint(P.cloth[0], team);
  const capeHex = tint(P.cloth[0], team);
  const bootHex = '#6e4a2f';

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

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, tabardHex, capeHex));
  rig.head.add(buildHead(P.steel, P.skin));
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

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.position.set(0.22, 0.75, 0);
  weapon.rotation.z = -2.2;
  weapon.rotation.x = 0.7;
  weapon.scale.setScalar(1.3);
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

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, null, null));
  rig.head.add(buildHead(P.ink, P.skin));

  const hood = part(cap(0.15, 0.18), clothHex);
  hood.position.y = 0.15;
  rig.head.add(hood);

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

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.position.set(0.22, 0.75, 0);
  weapon.rotation.z = -2.2;
  weapon.rotation.x = 0.7;
  weapon.scale.setScalar(1.3);
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildHearthkeeper({ team } = {}) {
  const clothHex = tint('#c8bfa8', team);
  const bootHex = '#6e4a2f';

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

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, '#f5e6c8', null));
  rig.head.add(buildHead(P.skin, P.skin));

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

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.position.set(0.22, 0.75, 0);
  weapon.rotation.z = -2.2;
  weapon.rotation.x = 0.7;
  weapon.scale.setScalar(1.3);
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildEmberwright({ team } = {}) {
  const clothHex = tint('#4a2f5f', team);
  const bootHex = '#3a2a1a';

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

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, null, null));
  rig.head.add(buildHead(P.ink, P.skin));

  const hat = part(cone(0.16, 0.24), '#6a4f8f');
  hat.position.y = 0.26;
  rig.head.add(hat);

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

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.position.set(0.22, 0.75, 0);
  weapon.rotation.z = -2.2;
  weapon.rotation.x = 0.7;
  weapon.scale.setScalar(1.3);
  root.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export function buildSilkcut({ team } = {}) {
  const clothHex = tint('#5a3a4a', team);
  const bootHex = '#3a2a2a';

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

  rig.torso.position.set(0, 0.45, 0);
  rig.head.position.set(0, 0.83, 0);
  rig.armL.position.set(-0.22, 0.75, 0);
  rig.armR.position.set(0.22, 0.75, 0);
  rig.legL.position.set(-0.1, 0.45, 0);
  rig.legR.position.set(0.1, 0.45, 0);

  rig.torso.add(buildTorso(clothHex, P.gold, '#8a5a6a', null));
  rig.head.add(buildHead(P.ink, P.skin));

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

  const weapon = buildSword(P.ink, P.gold, P.steel);
  weapon.position.set(0.22, 0.75, 0);
  weapon.rotation.z = -2.2;
  weapon.rotation.x = 0.7;
  weapon.scale.setScalar(1.3);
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