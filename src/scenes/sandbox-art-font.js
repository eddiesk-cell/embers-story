import * as THREE from 'three';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';

// Renders the font's own output to a canvas, then shows that canvas on a plane.
// Text is drawn at the game's 2x UI scale and shown at 3x so the pixel art is visible.

const SCALE = 6; // render scale of the text canvas
const DISPLAY = 0.09; // world units per rendered canvas pixel

function textCanvas(str, opts) {
  const m = measure(str);
  const pad = opts.shadow === false ? 0 : SCALE;
  const w = (m.w + pad * 2) * SCALE;
  const h = (m.h + pad * 2) * SCALE;
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawText(g, str, pad, pad, { ...opts, scale: SCALE });
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return { tex: t, w: c.width / SCALE * DISPLAY, h: c.height / SCALE * DISPLAY };
}

export async function create(ctx) {
  const { THREE } = ctx;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const disposables = [];

  // ART §10 contract: drawText + ink shadow, 2x UI text shown at 4x.
  const lines = [
    { text: 'EMBER STORY', colour: PALETTE['gold-light'], y: 8.0 },
    { text: 'THE FIRE REMEMBERS', colour: PALETTE.paper, y: 6.0 },
    { text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', colour: PALETTE.paper, y: 3.6 },
    { text: 'abcdefghijklmnopqrstuvwxyz', colour: PALETTE['stone-light'], y: 2.0 },
    { text: '0123456789  .,!?-,:\'/()+*=%#<>', colour: PALETTE['stone-light'], y: 0.4 },
    { text: 'THE QUICK BROWN FOX JUMPS', colour: PALETTE.paper, y: -1.6 },
    { text: 'g j p q y  descend  below  baseline', colour: PALETTE['red-light'], y: -3.4 },
  ];

  for (const line of lines) {
    const { tex, w, h } = textCanvas(line.text, { colour: line.colour });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
    const geo = new THREE.PlaneGeometry(w, h);
    const meshW = w;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-meshW / 2 + 0.5, line.y, 0);
    scene.add(mesh);
    disposables.push(mat, tex, geo);
  }

  // ART §9/§10: damage numbers at 1x — normal white, crit gold, heal, miss grey.
  const dmgY = -5.8;
  const dmgX = -8;
  const numbers = [
    { text: '-12', colour: '#ffffff' },
    { text: '-34', colour: PALETTE['gold-light'] },
    { text: '+8', colour: PALETTE['ember-glow'] },
    { text: 'MISS', colour: PALETTE['stone-light'] },
  ];
  for (let i = 0; i < numbers.length; i++) {
    const { tex, w, h } = textCanvas(numbers[i].text, { colour: numbers[i].colour });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
    const geo = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(dmgX + i * 4.0 + w / 2, dmgY, 0);
    scene.add(mesh);
    disposables.push(mat, tex, geo);
  }

  // Lit version: same text on a MeshStandardMaterial so the lighting is visible.
  const lit = textCanvas('LIT TEXT', { colour: PALETTE['gold-light'] });
  const litMat = new THREE.MeshStandardMaterial({ map: lit.tex, transparent: true, side: THREE.DoubleSide, depthTest: false });
  const litGeo = new THREE.PlaneGeometry(lit.w, lit.h);
  const litMesh = new THREE.Mesh(litGeo, litMat);
  litMesh.position.set(-lit.w / 2 + 0.5, -8.2, 0);
  scene.add(litMesh);
  disposables.push(litMat, lit.tex, litGeo);

  const sun = new THREE.DirectionalLight('#ffffff', 2.0);
  sun.position.set(-3, 6, 4);
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#808090', 0.5));

  const cam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, -1, 34);
  cam.lookAt(0, -1, 0);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}