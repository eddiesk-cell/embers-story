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
  const groundGeo = track(new THREE.PlaneGeometry(40, 40));
  const groundMat = track(new THREE.MeshStandardMaterial({ color: '#6a7a5a', roughness: 1 }));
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
  flat.position.set(-10, 0, 0);
  flat.castShadow = true;
  scene.add(flat);

  // Voxel knight copies.
  const knight = voxelKnight(scene);
  const angles = [-5, 0, 35, 90, 180]; // degrees: flat-sprite-adjacent front, ¾, side, back
  const xs = [-6.5, -3.5, -0.5, 2.5, 5.5, 9];
  const copies = [];
  for (let i = 0; i < 5; i++) {
    const k = i === 0 ? voxelKnight(scene) : { group: knight.group.clone(true), meshes: [] };
    const holder = new THREE.Group();
    holder.position.set(xs[i + 1], 0, 0);
    holder.rotation.y = (angles[i + 1] * Math.PI) / 180;
    holder.add(k.group);
    scene.add(holder);
    copies.push(holder);
  }
  // First extra copy (front-facing) also gets a slow spin: reuse the first voxel set on a turntable.
  const spinner = voxelKnight(scene);
  const spinHolder = new THREE.Group();
  spinHolder.position.set(xs[5], 0, 0);
  spinHolder.add(spinner.group);
  scene.add(spinHolder);
  copies.push(spinHolder);

  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-6, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#9090a0', 0.5));

  const cam = new THREE.PerspectiveCamera(45, 1280 / 720, 0.1, 100);
  cam.position.set(0, 1.2, 13);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;
  let t = 0;

  return {
    scene, camera: cam,
    update(dt) {
      t += dt;
      spinHolder.rotation.y = t * 0.4;
    },
    dispose() {
      knight.dispose();
      copies.forEach(() => {});
      disposables.forEach((d) => d.dispose && d.dispose());
    },
  };
}