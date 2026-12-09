import * as THREE from 'three';
import { enemySprite } from '../art/sprites/enemies.js';

const HUMANS = ['compact-soldier', 'compact-crossbow', 'compact-war-priest', 'cinder-knight', 'hollow-warden'];
const CREATURES = ['emberwolf', 'moss-toad', 'ash-wraith', 'bridge-troll', 'ember-sentinel'];

function texFrom(id, dir, frame, scale) {
  const s = enemySprite(id, dir, frame);
  const c = document.createElement('canvas');
  c.width = s.width * scale; c.height = s.height * scale;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(s.canvas, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1410');

  const meshes = [];
  const add = (id, dir, frame, x, y, scale) => {
    const tex = texFrom(id, dir, frame, scale);
    const s = enemySprite(id, dir, frame);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(s.width / 32 * scale * 0.6, s.height / 32 * scale * 0.6);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    meshes.push({ mat, tex, geo });
  };

  // Row 1: every enemy, front view, big (scale 6). Sprites up to 9 units tall.
  const all = [...HUMANS, ...CREATURES];
  const spacing = 4.0;
  const startX = -((all.length - 1) * spacing) / 2;
  all.forEach((id, i) => add(id, 'front', 0, startX + i * spacing, 6.0, 6));

  // Row 2: warden 3 phases (frames 0,1,2) + back-view knight + bobbing wolf.
  add('hollow-warden', 'front', 0, -9.6, -1.0, 8);
  add('hollow-warden', 'front', 1, -3.2, -1.0, 8);
  add('hollow-warden', 'front', 2, 3.2, -1.0, 8);
  add('cinder-knight', 'back', 0, 8.0, -1.0, 8);
  add('emberwolf', 'front', 2, 12.0, -1.0, 8);

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.4));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(1.0, 2.5, 26);
  cam.lookAt(1.0, 2.5, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      meshes.forEach(({ mat, tex, geo }) => { geo.dispose(); mat.dispose(); tex.dispose(); });
    },
  };
}