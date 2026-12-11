import * as THREE from 'three';

function makeTexture(draw, w = 32, h = 32) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

function grassTexture() {
  return makeTexture((g, w, h) => {
    g.fillStyle = '#3a7a2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = ['#4a9a3e', '#2a6a22', '#5ab04e'][i % 3];
      g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 2);
    }
  });
}

function dirtTexture() {
  return makeTexture((g, w, h) => {
    g.fillStyle = '#5a4a2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = ['#6a5a3e', '#4a3a1e', '#7a6a4e'][i % 3];
      g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 2);
    }
  });
}

function characterTexture() {
  return makeTexture((g, w, h) => {
    g.fillStyle = '#d4a478'; g.fillRect(10, 4, 12, 12);
    g.fillStyle = '#3a2a1a'; g.fillRect(12, 7, 3, 2); g.fillRect(17, 7, 3, 2);
    g.fillStyle = '#6a3a2a'; g.fillRect(10, 0, 12, 6);
    g.fillStyle = '#4a4a6a'; g.fillRect(8, 16, 16, 16);
    g.fillStyle = '#2a2a4a'; g.fillRect(8, 16, 16, 2);
    g.fillStyle = '#d4a478'; g.fillRect(4, 18, 4, 8); g.fillRect(24, 18, 4, 8);
    g.fillStyle = '#3a2a1a'; g.fillRect(10, 32, 5, 12); g.fillRect(17, 32, 5, 12);
  }, 32, 48);
}

export async function create(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2a');

  const grass = grassTexture();
  const dirt = dirtTexture();

  const grassMat = new THREE.MeshLambertMaterial({ map: grass });
  const dirtMat = new THREE.MeshLambertMaterial({ map: dirt });

  const grid = [];
  for (let x = 0; x < 8; x++) {
    grid[x] = [];
    for (let z = 0; z < 8; z++) {
      const h = 0.5 + (Math.sin(x * 0.7) + Math.cos(z * 0.9)) * 0.3;
      grid[x][z] = Math.max(0.5, Math.round(h * 2) / 2);
    }
  }

  const blocks = [];
  for (let x = 0; x < 8; x++) {
    for (let z = 0; z < 8; z++) {
      const h = grid[x][z];
      const geo = new THREE.BoxGeometry(1, h, 1);
      const mat = [dirtMat, dirtMat, grassMat, dirtMat, dirtMat, dirtMat];
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x - 3.5, h / 2, z - 3.5);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
      blocks.push(mesh);
    }
  }

  const sun = new THREE.DirectionalLight('#ffffff', 1.5);
  sun.position.set(5, 8, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  const warm = new THREE.PointLight('#ffa050', 30, 15, 2);
  warm.position.set(2, 4, 2);
  scene.add(warm);

  const amb = new THREE.AmbientLight('#404060', 0.3);
  scene.add(amb);

  const charTex = characterTexture();
  const charMat = new THREE.MeshLambertMaterial({
    map: charTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    transparent: true,
  });
  charMat.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: charTex,
    alphaTest: 0.5,
  });
  const charGeo = new THREE.PlaneGeometry(1, 1.5);
  const char = new THREE.Mesh(charGeo, charMat);
  char.position.set(-0.5, grid[3][3] + 0.75, -0.5);
  char.castShadow = true;
  char.receiveShadow = true;
  scene.add(char);

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  let camAngle = Math.PI / 4;
  let camDist = 12;
  let camHeight = 8;

  function updateCamera(dt) {
    const keys = window.__keys || {};
    if (keys['q']) camAngle -= dt * 1.5;
    if (keys['e']) camAngle += dt * 1.5;
    cam.position.x = Math.cos(camAngle) * camDist;
    cam.position.z = Math.sin(camAngle) * camDist;
    cam.position.y = camHeight;
    cam.lookAt(0, 0, 0);
    char.rotation.y = Math.atan2(cam.position.x - char.position.x, cam.position.z - char.position.z);
  }

  function onKeyDown(e) { window.__keys = window.__keys || {}; window.__keys[e.key.toLowerCase()] = true; }
  function onKeyUp(e) { if (window.__keys) window.__keys[e.key.toLowerCase()] = false; }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  window.__ember.sandbox = {
    get facingDot() {
      const nx = Math.sin(char.rotation.y);
      const nz = Math.cos(char.rotation.y);
      const dx = cam.position.x - char.position.x;
      const dz = cam.position.z - char.position.z;
      const len = Math.sqrt(dx * dx + dz * dz);
      return (nx * dx + nz * dz) / len;
    }
  };

  return {
    scene,
    camera: cam,
    update(dt) { updateCamera(dt); },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      grass.dispose(); dirt.dispose(); charTex.dispose();
      grassMat.dispose(); dirtMat.dispose();
      blocks.forEach(b => { b.geometry.dispose(); b.material.forEach(m => m.dispose()); });
      charMat.dispose(); charMat.customDepthMaterial.dispose(); charGeo.dispose();
    },
  };
}