import * as THREE from 'three';
import { weaponPart } from '../art/sprites/weapons.js';

const KINDS = ['sword', 'axe', 'knife', 'bow', 'crossbow', 'staff', 'rod', 'shield'];
const SCALE = 4;
const PW = 32, PH = 48;

// Grey 32x48 body silhouette (ART §3 layer 4 behind layer 5).
function bodyData() {
  const img = new ImageData(PW, PH);
  const fill = (x, y, w, h) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const k = (j * PW + i) * 4;
      img.data[k] = 0x5c; img.data[k + 1] = 0x56; img.data[k + 2] = 0x70; img.data[k + 3] = 255;
    }
  };
  fill(13, 4, 10, 10); // head
  fill(10, 15, 12, 14); // body
  fill(12, 29, 2, 13); fill(17, 29, 2, 13); // legs
  return img;
}

function composite(kind, dir, frame) {
  const body = bodyData();
  const wp = weaponPart(kind, dir, frame);
  const d = body.data, w = wp.data;
  for (let k = 0; k < w.length; k += 4) if (w[k + 3]) { d[k] = w[k]; d[k + 1] = w[k + 1]; d[k + 2] = w[k + 2]; d[k + 3] = w[k + 3]; }
  return body;
}

function texFrom(data) {
  const small = document.createElement('canvas');
  small.width = PW; small.height = PH;
  small.getContext('2d').putImageData(data, 0, 0);
  const c = document.createElement('canvas');
  c.width = PW * SCALE; c.height = PH * SCALE;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(small, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

function quad(scene, meshes, data, x, y) {
  const tex = texFrom(data);
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(PW / PH * 3.2, 3.2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, 0);
  scene.add(mesh);
  meshes.push({ mat, tex, geo });
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#241c2c');

  const meshes = [];
  const sx = 4.2;
  const ox = -((KINDS.length - 1) * sx) / 2;

  // front and back views of every kind, each over the body silhouette
  for (let i = 0; i < KINDS.length; i++) {
    quad(scene, meshes, composite(KINDS[i], 'front', 0), ox + i * sx, 4.5);
    quad(scene, meshes, composite(KINDS[i], 'back', 0), ox + i * sx, -1.0);
  }

  // 3 key frames of the sword and bow attacks (ART §4)
  [['sword', 0], ['sword', 1], ['sword', 2], ['bow', 0], ['bow', 2], ['bow', 4]].forEach(([kind, frame], i) => {
    quad(scene, meshes, composite(kind, 'front', frame), ox + 2.1 + (i - 2.5) * sx, -6.5);
  });

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#c0c0d0', 0.5));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, -1, 22);
  cam.lookAt(0, -1, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      meshes.forEach(({ mat, tex, geo }) => { geo.dispose(); mat.dispose(); tex.dispose(); });
    },
  };
}