import { createPostfx } from '../render/postfx.js';

export async function create(ctx) {
  const { THREE, renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101828');

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.5, 30),
    new THREE.MeshLambertMaterial({ color: '#4a3a2e' }),
  );
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  scene.add(floor);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffd766' }),
  );
  glow.position.set(0, 1.5, 0);
  scene.add(glow);

  const torch = new THREE.PointLight('#ffa02e', 20, 20, 2);
  torch.position.set(0, 2, 0);
  scene.add(torch);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2 + (i % 3), 1),
      new THREE.MeshLambertMaterial({ color: '#5c5670' }),
    );
    pillar.position.set(Math.cos(a) * 8, (2 + (i % 3)) / 2, Math.sin(a) * 8);
    pillar.castShadow = pillar.receiveShadow = true;
    scene.add(pillar);
  }

  const sun = new THREE.DirectionalLight('#ff8a50', 1.6);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#4a5a9a', 0.5));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(9, 6, 9);
  cam.lookAt(0, 1, 0);
  renderer.setSize(window.innerWidth, window.innerHeight);

  const postfx = createPostfx(renderer, scene, cam);
  postfx.setMap('b4');
  postfx.setSize(window.innerWidth, window.innerHeight);

  return {
    scene,
    camera: cam,
    postfx,
    update(dt) { glow.position.y = 1.5 + Math.sin(dt * 2) * 0.3; postfx.render(dt); },
    dispose() {
      floor.geometry.dispose(); floor.material.dispose();
      glow.geometry.dispose(); glow.material.dispose();
    },
  };
}