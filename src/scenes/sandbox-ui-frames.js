// m-ui-frames — sandbox: shows frame(g, x, y, w, h, title, style) output alone, big and unlit (ART §9).

import * as THREE from 'three';
import { frame } from '../ui/frames.js';
import { PALETTE } from '../art/palette.js';

// Render the widget at 2x into a canvas, then show it so the pixel art is readable.
const DISPLAY = 0.09; // world units per rendered canvas pixel

function panelCanvas(w, h, title, style) {
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  console.log('=== PANEL CANVAS DEBUG ===');
  console.log('Panel title:', title, 'type:', typeof title, 'length:', title.length);
  console.log('Panel title chars:', Array.from(title).map(c => c + '(' + c.charCodeAt(0) + ')').join(' '));
  frame(g, 0, 0, w, h, title, style);
  console.log('=== END FRAME DEBUG ===');
  
  // Dump title area pixels
  if (title) {
    console.log('=== ABOUT TO DUMP PIXELS for "' + title + '" ===');
    const dump = [];
    for (let y = 0; y < 20; y++) {
      let row = 'y=' + y + ': ';
      for (let x = 0; x < Math.min(w * 2, 120); x++) {
        const p = g.getImageData(x, y, 1, 1).data;
        if (p[3] === 0) row += ' '; // transparent
        else if (p[0] === 0xf0 && p[1] === 0xd0 && p[2] === 0x70) row += 'G'; // gold-light (text)
        else if (p[0] === 0xd0 && p[1] === 0xa0 && p[2] === 0x30) row += 'Y'; // gold (border/studs)
        else if (p[0] === 0x24 && p[1] === 0x1c && p[2] === 0x2c) row += '.'; // ink (background)
        else row += '?'; // other
      }
      dump.push(row);
    }
    console.log('=== TITLE PIXELS for "' + title + '" (canvas ' + w + 'x' + h + ') ===');
    console.log(dump.join('\n'));
    console.log('=== END TITLE PIXELS ===');
  }
  
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return { tex: t, w: w * 2 * DISPLAY, h: h * 2 * DISPLAY };
}

export async function create(ctx) {
  const { THREE: T } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);
  const disposables = [];

  // 6 panels in a 3x2 grid with 16px gaps, one of each style.
  const panels = [
    { w: 96, h: 64, title: 'PARTY', style: 'panel', col: 0, row: 0 },
    { w: 96, h: 64, title: 'JOBS', style: 'panel', col: 1, row: 0 },
    { w: 128, h: 48, title: 'SHOP', style: 'dialogue', col: 2, row: 0 },
    { w: 48, h: 32, title: 'OK', style: 'button', col: 0, row: 1 },
    { w: 160, h: 96, title: 'DIALOGUE', style: 'dialogue', col: 1, row: 1 },
    { w: 64, h: 32, title: '', style: 'button', col: 2, row: 1 },
  ];

  const GAP = 16 * DISPLAY; // 16px gap in world units

  // Calculate grid dimensions.
  const maxW = Math.max(...panels.map(p => p.w * 2 * DISPLAY));
  const maxH = Math.max(...panels.filter(p => p.row === 0).map(p => p.h * 2 * DISPLAY));
  const gridW = 3;
  const totalW = gridW * maxW + (gridW - 1) * GAP;
  const totalH = 2 * maxH + GAP;

  for (const p of panels) {
    console.log('=== SANDBOX PANEL DEBUG ===');
    console.log('Panel title:', JSON.stringify(p.title), 'type:', typeof p.title, 'length:', p.title.length);
    console.log('Panel title chars:', Array.from(p.title).map(c => c + '(' + c.charCodeAt(0) + ')').join(' '));
    const { tex, w, h } = panelCanvas(p.w, p.h, p.title, p.style);
    console.log('SANDBOX panel:', p.title, 'style:', p.style, 'w:', p.w, 'h:', p.h);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
    const geo = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(geo, mat);

    // Position: center each panel within its grid cell.
    const cellX = -totalW / 2 + p.col * (maxW + GAP) + maxW / 2;
    const cellY = totalH / 2 - p.row * (maxH + GAP) - maxH / 2;

    mesh.position.set(cellX, cellY, 0);
    scene.add(mesh);
    disposables.push(mat, tex, geo);
  }

  // OrthographicCamera for UI (unlit, no perspective distortion).
  const aspect = window.innerWidth / window.innerHeight;
  const viewSize = 24; // wide enough to show all 6 panels with gaps
  const cam = new THREE.OrthographicCamera(
    -viewSize * aspect, viewSize * aspect,
    viewSize, -viewSize,
    0.1, 100
  );
  cam.position.set(0, 0, 10);
  cam.lookAt(0, 0, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}