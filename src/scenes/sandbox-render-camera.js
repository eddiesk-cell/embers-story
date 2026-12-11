import * as THREE from 'three';
import { battleCamera, townCamera } from '../render/camera.js';

export async function create(ctx) {
  const { renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1a2e');

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.5, 16),
    new THREE.MeshLambertMaterial({ color: '#4a3a2e' }),
  );
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  scene.add(floor);

  for (let i = 0; i < 5; i++) {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshLambertMaterial({ color: ['#c4956a', '#8a6a4e', '#a47a5e', '#6a5a3e', '#b48a6e'][i] }),
    );
    cube.position.set(i * 2 - 4, 0.5, 0);
    cube.castShadow = true;
    cube.receiveShadow = true;
    scene.add(cube);
  }

  const sun = new THREE.DirectionalLight('#fff2d0', 2);
  sun.position.set(5, 10, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  scene.add(sun);

  scene.add(new THREE.AmbientLight('#8aa8d8', 0.45));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(8, 8, 8);
  cam.lookAt(0, 0, 0);

  const battle = battleCamera({ lookAt: () => {} });
  battle.frame({ x: 0, y: 0, z: 0 });
  battle.rotate(+1);

  let mode = 'battle';
  const town = townCamera({ lookAt: () => {} });
  town.frame({ x: 0, y: 0, z: 0 });

  function onKeyDown(e) {
    if (e.key === ' ') { mode = mode === 'battle' ? 'town' : 'battle'; }
    if (e.key === 'ArrowLeft') battle.rotate(-1);
    if (e.key === 'ArrowRight') battle.rotate(+1);
    if (e.key === 'ArrowUp') battle.zoom(+1);
    if (e.key === 'ArrowDown') battle.zoom(-1);
  }
  window.addEventListener('keydown', onKeyDown);

  let elapsed = 0;
  return {
    scene,
    camera: cam,
    update(dt) {
      elapsed += dt;
      if (mode === 'battle') {
        battle.update(dt);
        const p = battle.camera.position;
        cam.position.set(p.x, p.y, p.z);
        cam.lookAt(0, 0, 0);
      } else {
        town.update(dt);
        const p = town.camera.position;
        cam.position.set(p.x, p.y + 5, p.z + 5);
        cam.lookAt(p.x, p.y, p.z);
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      battle.dispose();
      town.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    },
  };
}