import * as THREE from "three";

export async function create(ctx) {
  const { renderer } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0a1a");
  const cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 5);
  cam.lookAt(0, 0, 0);
  return { scene, camera: cam, update() {}, dispose() {} };
}
