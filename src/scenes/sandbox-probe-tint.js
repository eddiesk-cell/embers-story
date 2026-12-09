import { bodyPart } from '../art/sprites/body.js';

export async function create(ctx) {
  const img = bodyPart('ashblade', 'front', 0);
  const seen = new Map();
  for (let i = 0; i < img.data.length; i += 4) {
    if (!img.data[i + 3]) continue;
    const hex = '#' + [img.data[i], img.data[i + 1], img.data[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
    seen.set(hex, (seen.get(hex) || 0) + 1);
  }
  console.log('BODY_COLORS', JSON.stringify([...seen.entries()].sort((a, b) => b[1] - a[1])));
  window.__ember.ready = true;
  return { scene: ctx.THREE ? new ctx.THREE.Scene() : null, camera: { position: { set() {} } }, update() {}, dispose() {} };
}
