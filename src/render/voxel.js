// m-render-voxel — ashblade (the knight) as instanced voxel cubes: one cube per solid
// sprite pixel, per-layer thickness so the figure reads as a solid person from the side.
// Exports: voxelKnight(scene) -> {group, dispose()}.
import * as THREE from 'three';
import { bodyPart } from '../art/sprites/body.js';
import { clothesPart } from '../art/sprites/clothes.js';
import { weaponPart } from '../art/sprites/weapons.js';

// ART §4: sprite quad 1.0×1.5 world units -> same height as the flat sprite.
const PX = 1 / 32, PY = 1.5 / 48;

// Paper-doll layer order (sprites/index.js unitSprite): body, armor, helm, weapon.
// Back view: weapon under the body. Thickness per layer (ART §3): head+helmet deepest,
// body medium, limbs thinner, sword thin.
const THICK = { body: 0.5, armor: 0.62, helm: 0.78, weapon: 0.14 };
// shortcut: body layer is split by row band — rows above the shoulders get head depth,
// rows below get limb depth. Without per-part masks in body.js this is the cheap split.
const HEAD_ROW = 11;
const LIMB_THICK = 0.34;

function layerBoxes(canvas, thick) {
  const g = canvas.getContext('2d');
  const d = g.getImageData(0, 0, 32, 48).data;
  const boxes = [];
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 32; x++) {
      const i = (y * 32 + x) * 4;
      if (d[i + 3] < 128) continue;
      const t = typeof thick === 'function' ? thick(y) : thick;
      boxes.push({
        x: (x - 15.5) * PX,
        y: (23.5 - y) * PY,
        z: t,
        color: `#${((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, '0')}`,
      });
    }
  }
  return boxes;
}

function layerCanvas(imageData) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 48;
  c.getContext('2d').putImageData(imageData, 0, 0);
  return c;
}

function knightLayers(dir, frame = 0) {
  const layers = [
    { name: 'body', data: bodyPart('ashblade', dir, frame) },
    { name: 'armor', data: clothesPart('armor', 'ashblade', dir, frame) },
    { name: 'helm', data: clothesPart('helm', 'ashblade', dir, frame) },
    { name: 'weapon', data: weaponPart('sword', dir, frame) },
  ];
  // Back view: weapon under the body (same order flip as unitSprite).
  if (dir === 'back') layers.unshift(layers.pop());
  return layers;
}

function buildInstanced(boxes, scene, geo, mat) {
  const inst = new THREE.InstancedMesh(geo, mat, boxes.length);
  const m = new THREE.Matrix4();
  boxes.forEach((b, i) => {
    m.makeScale(1, 1, b.z / PX);
    m.setPosition(b.x, b.y, 0);
    inst.setMatrixAt(i, m);
    inst.setColorAt(i, new THREE.Color(b.color));
  });
  inst.castShadow = true;
  inst.receiveShadow = true;
  scene.add(inst);
  return inst;
}

export function voxelKnight(scene) {
  const geo = new THREE.BoxGeometry(PX, PY, PX);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const group = new THREE.Group();
  const insts = [];

  for (const dir of ['front', 'back']) {
    // Front colours from the front view, back colours from the back view: each dir's
    // layers are built with their own layer functions, so the back face is genuinely the
    // back view, not the front mirrored.
    for (const layer of knightLayers(dir)) {
      const thick = layer.name === 'body'
        ? (y) => (y < HEAD_ROW ? THICK.body : LIMB_THICK)
        : THICK[layer.name];
      const boxes = layerBoxes(layerCanvas(layer.data), thick);
      if (boxes.length) insts.push(buildInstanced(boxes, group, geo, mat));
    }
  }
  // shortcut: front and back copies share z=0 plane — from the side you see one depth set,
  // which is enough for the test screen; a game-ready figure would offset the two shells.
  return {
    group, insts,
    dispose() {
      geo.dispose(); mat.dispose();
      insts.forEach((im) => im.dispose());
    },
  };
}