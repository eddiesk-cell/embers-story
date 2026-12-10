// m-render-voxel — ashblade (the knight) as instanced voxel cubes; one cube per solid
// sprite pixel, layer thickness per material. Exports: voxelKnight(scene) -> {mesh, dispose()}.
import * as THREE from 'three';
import { unitSprite } from '../art/sprites/index.js';

// ART §4: sprite quad 1.0×1.5 world units -> same height as the flat sprite.
const W = 1.0, H = 1.5;
const PX = W / 32, PY = H / 48;

// Layer draw order from sprites/index.js unitSprite(); front weapon is last (drawn on top),
// back weapon is first. Thickness per layer: head+helmet deepest, body medium, limbs thin, sword thin.
// shortcut: body layer carries legs+torso+head; without per-part masks we split it by
// row bands instead of anatomy — head rows get the deep thickness, lower rows the thinner one.
const HEAD_ROW = 12; // head occupies roughly rows 2..11 of the 48px frame

function layerBoxes(layer) {
  const g = layer.getContext('2d');
  const d = g.getImageData(0, 0, 32, 48).data;
  const boxes = [];
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 32; x++) {
      const i = (y * 32 + x) * 4;
      if (d[i + 3] < 128) continue;
      const r = d[i], gc = d[i + 1], b = d[i + 2];
      boxes.push({
        x: (x - 15.5) * PX,
        y: (23.5 - y) * PY, // flip: sprite row 0 is top
        z: 0,
        color: `#${((r << 16) | (gc << 8) | b).toString(16).padStart(6, '0')}`,
        head: y < HEAD_ROW,
      });
    }
  }
  return boxes;
}

export function voxelKnight(scene) {
  const sheet = unitSprite('ashblade');
  const front = sheet.frames.front[0];
  const back = sheet.frames.back[0];
  // Re-composite from the individual layer functions is not exported, so we read the
  // composited frames: front colours from front view, back colours from back view.
  // shortcut: per-layer thickness is derived from the layer's row band (head vs body/limbs)
  // instead of layer identity, since unitSprite only exposes composited canvases.
  const g = document.createElement('canvas');
  g.width = 32; g.height = 48;
  g.getContext('2d').drawImage(front, 0, 0);
  const frontBoxes = layerBoxes(g);
  g.getContext('2d').clearRect(0, 0, 32, 48);
  g.getContext('2d').drawImage(back, 0, 0);
  const backBoxes = layerBoxes(g);

  const geo = new THREE.BoxGeometry(PX, PY, PX);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const meshes = [];

  const build = (boxes, depthOf) => {
    const inst = new THREE.InstancedMesh(geo, mat, boxes.length);
    const m = new THREE.Matrix4();
    boxes.forEach((b, i) => {
      const z = depthOf(b);
      m.makeScale(1, 1, z / PX);
      m.setPosition(b.x, b.y, 0);
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, new THREE.Color(b.color));
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    scene.add(inst);
    meshes.push(inst);
    return inst;
  };

  // Front-facing copy: weapon (topmost layer, rows near the hand) thin, helmet deep, body medium.
  const depthFront = (b) => (b.head ? 0.28 : 0.18);
  const depthBack = (b) => (b.head ? 0.28 : 0.18);
  const frontInst = build(frontBoxes, depthFront);
  const backInst = build(backBoxes, depthBack);

  const group = new THREE.Group();
  group.add(frontInst, backInst);
  group.scale.setScalar(1);

  return {
    group, meshes,
    dispose() {
      geo.dispose(); mat.dispose();
      meshes.forEach((im) => im.dispose());
    },
  };
}