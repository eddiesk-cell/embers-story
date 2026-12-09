import * as THREE from 'three';
import { prop } from '../art/props.js';
import { lightRig } from '../render/lights.js';
import { PALETTE } from '../art/palette.js';

const KINDS = ['tree', 'dead-tree', 'rock', 'torch', 'crate', 'fence', 'pillar', 'house'];

function labelTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = PALETTE.white;
  g.font = '14px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 16);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshLambertMaterial({ color: PALETTE['ground-noon'] }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const rig = lightRig(scene, 'b1');

  const spacing = 1.0;
  const offsetX = -((KINDS.length - 1) * spacing) / 2;
  for (let i = 0; i < KINDS.length; i++) {
    const kind = KINDS[i];
    const x = offsetX + i * spacing, z = 0;
    const g = prop(kind, 'b1', x, z);
    g.position.set(x, 0, z);
    scene.add(g);
    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.12),
      new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true }),
    );
    lbl.position.set(x, -0.1, 0.01);
    scene.add(lbl);
  }

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 3 * Math.sin(Math.PI / 6), 3 * Math.cos(Math.PI / 6));
  cam.lookAt(0, 0.75, 0);

  return {
    scene,
    camera: cam,
    update(dt) { rig.update(dt); },
    dispose() { rig.dispose(); },
  };
}