// p7-figure-kit: chibi knight (ashblade) using shared kit parts.
import * as THREE from 'three';
import {
  buildLeg, buildArm, buildTorso, buildHead, buildSword,
  makeRig, assembleFigure, makeAnimator, makeFigure,
  tint, P, box, part,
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
  weapon.position.set(0, -0.26, 0.04);
  rig.armR.add(weapon);

  Object.values(rig).forEach((r) => root.add(r));

  const animator = makeAnimator(rig, root);
  return makeFigure(root, animator);
}

export const HEROES = { ashblade: buildAshblade };