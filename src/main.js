import * as THREE from 'three';
import { emit } from './core/events.js';
import { musicSynth } from './audio/tracks/index.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

window.__ember = { ready: false, scene: '', errors: [] };

let scene = null;

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  if (scene && scene.camera) {
    scene.camera.aspect = window.innerWidth / window.innerHeight;
    scene.camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);

const ctx = {
  THREE,
  renderer,
  canvas,
  params,
  ui: Object.assign(document.createElement('div'), {
    style: 'position:absolute;top:0;left:0;width:100vw;height:100vh;pointer-events:none',
  }),
  async goto(name, extra) {
    if (scene && scene.dispose) scene.dispose();
    scene = null;
    const prev = window.__ember.scene;
    if (prev) emit('scene:exit', { name: prev });
    window.__ember.scene = name;
    emit('scene:enter', { name });
    ctx.ui.replaceChildren();
    if (extra) for (const [k, v] of Object.entries(extra)) params.set(k, v);
    try {
      const mod = await import(`./scenes/${name}.js`);
      scene = await mod.create(ctx);
    } catch (err) {
      console.error(err);
      window.__ember.errors.push(String(err));
      if (name !== 'sandbox') await ctx.goto('sandbox');
    }
  },
};
document.body.appendChild(ctx.ui);
canvas.tabIndex = 0;
canvas.focus();

// Audio unlock: resume on first key or pointer press.
const unlock = () => {
  musicSynth().ctx.resume?.();
  window.removeEventListener('keydown', unlock);
  window.removeEventListener('pointerdown', unlock);
};
window.addEventListener('keydown', unlock);
window.addEventListener('pointerdown', unlock);

let last = performance.now();
function loop(time) {
  const dt = Math.min(0.1, (time - last) / 1000);
  last = time;
  if (scene) {
    scene.update(dt, scene.postfx);
    if (scene.scene && scene.camera && !scene.postfx) renderer.render(scene.scene, scene.camera);
    if (!window.__ember.ready) window.__ember.ready = true;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

ctx.goto(params.get('scene') || 'title');