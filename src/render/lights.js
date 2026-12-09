import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';

const RIGS = {
  b1: { sun: [-0.5, 0.6, 0.4], color: '#ffb46e', intensity: 1.6, hemi: ['#8aa8d8', '#4a3a2e', 0.55], points: [] },
  b2: { sun: [0.2, 0.95, 0.2], color: '#fff2d0', intensity: 2.2, hemi: ['#cfe0e8', '#3a4a34', 0.6], points: [] },
  b3: { sun: [0.7, 0.35, -0.5], color: '#ff8a50', intensity: 1.3, hemi: [PALETTE['sky-dusk'], PALETTE['ground-dusk'], 0.5], points: [{ color: '#ffd766', range: 6, intensity: 25, pos: [0, 2, 0] }] },
  b4: { sun: [-0.3, 0.8, 0.3], color: '#4a5a9a', intensity: 0.5, hemi: ['#2e3a5c', '#16101c', 0.35], points: Array.from({ length: 4 }, (_, i) => ({ color: '#ffa02e', range: 5, intensity: 30, pos: [i - 1.5, 1.5, 0], flicker: 0.15 })) },
  b5: { sun: [0.4, 0.7, -0.3], color: '#ff6a30', intensity: 1.0, hemi: [PALETTE['hemi-fire-sky'], PALETTE['ground-fire'], 0.45], points: [
    ...Array.from({ length: 3 }, (_, i) => ({ color: '#ffa02e', range: 7, intensity: 50, pos: [i * 3 - 3, 0.5, 0] })),
    { color: '#c23c14', range: 4, intensity: 30, pos: [0, 1, 0] },
  ] },
  town: { sun: [-0.4, 0.7, 0.5], color: '#ffd8a0', intensity: 1.7, hemi: [PALETTE['hemi-town-sky'], PALETTE['ground-town'], 0.55], points: [
    { color: '#ffd766', range: 5, intensity: 25, pos: [-2, 2, 0] },
    { color: '#ffd766', range: 5, intensity: 25, pos: [2, 2, 0] },
  ] },
};

export function lightRig(scene, mapId) {
  const key = String(mapId || '').toLowerCase();
  const rig = RIGS[key];
  if (!rig) {
    return { update() {}, dispose() {} };
  }

  const sun = new THREE.DirectionalLight(rig.color, rig.intensity);
  sun.position.set(...rig.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(rig.hemi[0], rig.hemi[1], rig.hemi[2]);
  scene.add(hemi);

  const pts = [];
  const baseIntensities = [];
  for (const p of rig.points) {
    const light = new THREE.PointLight(p.color, p.intensity, p.range, 2);
    light.position.set(...p.pos);
    if (p.flicker) {
      light.castShadow = pts.filter((l) => l.castShadow).length < 2;
    }
    scene.add(light);
    pts.push(light);
    baseIntensities.push(p.intensity);
  }

  let time = 0;

  function update(dt) {
    time += dt;
    for (let i = 0; i < pts.length; i++) {
      const p = rig.points[i];
      if (p.flicker) {
        pts[i].intensity = baseIntensities[i] * (1 + p.flicker * Math.sin(time * 8 + i * 2.3));
      }
    }
  }

  function dispose() {
    scene.remove(sun);
    scene.remove(hemi);
    pts.forEach((l) => scene.remove(l));
    sun.dispose();
    hemi.dispose();
    pts.forEach((l) => l.dispose());
  }

  return { update, dispose };
}