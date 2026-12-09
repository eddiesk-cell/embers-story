import * as THREE from 'three';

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
  async goto(name, extra) {
    if (scene && scene.dispose) scene.dispose();
    scene = null;
    window.__ember.scene = name;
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