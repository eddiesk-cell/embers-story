import * as THREE from 'three';
import { prop } from '../art/props.js';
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

  const sun = new THREE.DirectionalLight(PALETTE['sun-noon'], 2.2);
  sun.position.set(5, 8, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10; sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#404060', 0.5));

  const spacing = 3.0;
  const offsetX = -((KINDS.length - 1) * spacing) / 2;
  for (let i = 0; i < KINDS.length; i++) {
    const kind = KINDS[i];
    const g = prop(kind, 'b1');
    g.position.set(offsetX + i * spacing, 0, 0);
    scene.add(g);
    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.3),
      new THREE.MeshBasicMaterial({ map: labelTexture(kind), transparent: true }),
    );
    lbl.position.set(offsetX + i * spacing, -0.2, 0.01);
    scene.add(lbl);
  }

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 4, 14);
  cam.lookAt(0, 0.8, 0);

  return {
    scene,
    camera: cam,
    update() {},
    dispose() {},
  };
}