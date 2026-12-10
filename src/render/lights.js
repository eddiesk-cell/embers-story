import * as THREE from 'three';
import { PALETTE } from '../art/palette.js';
import { get } from '../data/maps/index.js';

// p5-light: readable dawn. Sun stays low and warm (art direction), but lifted enough that
// grass/dirt/stone separate by hue rather than collapsing to the same dark value. Hemi
// ground colour is warmed too so shadows read as shadow, not as black.
const RIGS = {
  b1: { sun: [-0.5, 0.6, 0.4], color: '#ffd0a0', intensity: 2.6, hemi: ['#9ab8e8', '#6a5038', 0.9], points: [] },
  b2: { sun: [0.2, 0.95, 0.2], color: '#fff2d0', intensity: 3.0, hemi: ['#cfe0e8', '#3a4a34', 0.9], points: [] }, // p5-light2: lifted to fix crushed blacks
  b3: { sun: [0.7, 0.35, -0.5], color: '#ff8a50', intensity: 5.2, hemi: ['#9a8ab0', '#6a5454', 2.6], points: [] }, // p5-night-light: dusk orange, lifted to 55% of b1
  b4: { sun: [-0.3, 0.8, 0.3], color: '#7a8acc', intensity: 3.6, hemi: ['#7a8aac', '#5a5064', 2.6], points: [] }, // p5-night-light: night blue, lifted for tile-edge readability
  b5: { sun: [0.4, 0.7, -0.3], color: '#ff6a30', intensity: 2.2, hemi: [PALETTE['hemi-fire-sky'], PALETTE['ground-fire'], 1.2], points: [] }, // p5-night-light: lava red, lifted off black
  town: { sun: [-0.4, 0.7, 0.5], color: '#ffd8a0', intensity: 1.7, hemi: [PALETTE['hemi-town-sky'], PALETTE['ground-town'], 0.55], points: [
    { color: '#ffd766', range: 5, intensity: 25, pos: [-2, 2, 0] },
    { color: '#ffd766', range: 5, intensity: 25, pos: [2, 2, 0] },
  ] },
};

const tileCentre = (heights, x, y) => {
  const h = heights[y][x];
  return new THREE.Vector3(x + 0.5, h, y + 0.5);
};

function mapPoints(mapId) {
  const map = get(mapId);
  if (!map) return [];

  const key = String(mapId).toLowerCase();
  const heights = map.heights;
  const w = map.w, h = map.h;
  const cx = (w - 1) / 2, cy = (h - 1) / 2;

  if (key === 'b4') {
    return [
      tileCentre(heights, 3, 2).setY(heights[2][3] + 1.2),
      tileCentre(heights, 11, 2).setY(heights[2][11] + 1.2),
      tileCentre(heights, 3, 12).setY(heights[12][3] + 1.2),
      tileCentre(heights, 11, 12).setY(heights[12][11] + 1.2),
    ];
  }

  if (key === 'b5') {
    const lavaTiles = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (map.tiles[y][x].terrain === 'lava') lavaTiles.push({ x, y });
      }
    }
    if (lavaTiles.length === 0) return [];
    const first = lavaTiles[0];
    const last = lavaTiles[lavaTiles.length - 1];
    const mid = lavaTiles[Math.floor(lavaTiles.length / 2)];
    return [
      tileCentre(heights, first.x, first.y).setY(heights[first.y][first.x] + 0.5),
      tileCentre(heights, mid.x, mid.y).setY(heights[mid.y][mid.x] + 0.5),
      tileCentre(heights, last.x, last.y).setY(heights[last.y][last.x] + 0.5),
    ];
  }

  if (key === 'b3') {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (map.tiles[y][x].terrain === 'wood') {
          const pos = tileCentre(heights, x, y);
          if (y === 4 && x === 7) pos.setY(heights[4][7] + 1.5);
          return [pos];
        }
      }
    }
  }

  return [];
}

export function lightRig(scene, mapId) {
  const key = String(mapId || '').toLowerCase();
  const rig = RIGS[key];
  if (!rig) {
    return { update() {}, dispose() {} };
  }

  const map = get(mapId);
  const w = map ? map.w : 15, h = map ? map.h : 15;
  const cx = (w - 1) / 2, cy = (h - 1) / 2;
  const centre = new THREE.Vector3(cx, 0, cy);

  const sun = new THREE.DirectionalLight(rig.color, rig.intensity);
  const dir = new THREE.Vector3(...rig.sun).normalize();
  sun.position.set(centre.x + dir.x * 30, centre.y + dir.y * 30, centre.z + dir.z * 30);
  sun.target.position.set(centre.x, 0, centre.z);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(rig.hemi[0], rig.hemi[1], rig.hemi[2]);
  scene.add(hemi);

  const points = mapPoints(mapId);
  const pts = [];
  const baseIntensities = [];

  const isB4 = key === 'b4';
  const isB5 = key === 'b5';

  for (let i = 0; i < points.length; i++) {
    const color = isB4 ? '#ffa02e' : isB5 ? '#ffa02e' : '#ffd766';
    const range = isB4 ? 5 : isB5 ? 7 : 6;
    const intensity = isB4 ? 38 : isB5 ? 22 : 25; // p5-night-light: b4/b5 point lights lifted to keep the field off black
    const flicker = isB4 ? 0.15 : 0;

    const light = new THREE.PointLight(color, intensity, range, 2);
    light.position.copy(points[i]);
    if (flicker) {
      light.castShadow = pts.filter((l) => l.castShadow).length < 2;
    }
    scene.add(light);
    pts.push(light);
    baseIntensities.push(intensity);
  }

  let time = 0;

  function update(dt) {
    time += dt;
    for (let i = 0; i < pts.length; i++) {
      if (isB4) {
        pts[i].intensity = baseIntensities[i] * (1 + 0.15 * Math.sin(time * 8 + i * 2.3));
      }
    }
  }

  function setAura(worldPos) {
    if (isB5 && pts.length > 0) {
      pts[pts.length - 1].position.copy(worldPos);
    }
  }

  function dispose() {
    scene.remove(sun);
    scene.remove(sun.target);
    scene.remove(hemi);
    pts.forEach((l) => scene.remove(l));
    sun.dispose();
    hemi.dispose();
    pts.forEach((l) => l.dispose());
  }

  return { update, dispose, setAura };
}