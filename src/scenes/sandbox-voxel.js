// m-scenes-sandbox-voxel — ?scene=sandbox-voxel: flat sprite vs voxel knight from
// front / ¾ / side / back, plus one slowly turning copy, on a lit ground patch.
import * as THREE from 'three';
import { unitSprite } from '../art/sprites/index.js';
import { voxelKnight } from '../render/voxel.js';

const SCALE = 6.0; // same plane scale as sandbox-art-sprites-index.js

function texFrom(sheet, dir) {
  const c = document.createElement('canvas');
  c.width = 32 * SCALE; c.height = 48 * SCALE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(sheet.frames[dir][0], 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  // Ground patch: bright, receives shadows.
  const groundGeo = track(new THREE.PlaneGeometry(60, 60));
  const groundMat = track(new THREE.MeshStandardMaterial({ color: '#7d8f63', roughness: 1 }));
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.75; // sprite quad bottom sits on the ground
  ground.receiveShadow = true;
  scene.add(ground);

  // Flat sprite for comparison (same 1.0x1.5 quad as src/render/units.js).
  const sheet = unitSprite('ashblade');
  const flatGeo = track(new THREE.PlaneGeometry(1.0, 1.5));
  const flatTex = track(texFrom(sheet, 'front'));
  const flatMat = track(new THREE.MeshStandardMaterial({ map: flatTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
  const flat = new THREE.Mesh(flatGeo, flatMat);
  flat.position.set(-7.5, 0, 0);
  flat.castShadow = true;
  scene.add(flat);

  // Voxel knight copies: front, ¾, side, back + one spinning.
  const angles = [0, 45, 90, 180]; // front, three-quarters, side, back
  const xs = [-4.5, -1.5, 1.5, 4.5, 7.5];
  const holders = [];
  for (let i = 0; i < 5; i++) {
    const k = voxelKnight(scene);
    const holder = new THREE.Group();
    holder.position.set(xs[i], 0, 0);
    holder.rotation.y = ((i < 4 ? angles[i] : 0) * Math.PI) / 180;
    k.group.scale.setScalar(2); // shortcut: 2x display scale for judging; true sprite height is 1.5
    holder.add(k.group);
    scene.add(holder);
    holders.push(holder);
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(-6, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#b0b0c0', 0.6));
  const rim = new THREE.DirectionalLight('#cfd6ff', 1.2);
  rim.position.set(4, 3, -6);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#fff4e0', 1.4);
  fill.position.set(0, 2, 8);
  scene.add(fill);

  const cam = new THREE.PerspectiveCamera(45, 1280 / 720, 0.1, 100);
  cam.position.set(0, 1.5, 11.5);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;
  let t = 0;

  return {
    scene, camera: cam,
    update(dt) {
      t += dt;
      holders[4].rotation.y = t * 0.4; // slowly turn the last copy
    },
    dispose() {
      disposables.forEach((d) => d.dispose && d.dispose());
    },
  };
}