import { enemySprite } from '../art/sprites/enemies.js';

export async function create(ctx) {
  const ids = ['compact-soldier', 'compact-crossbow', 'compact-war-priest', 'cinder-knight', 'hollow-warden',
               'emberwolf', 'moss-toad', 'ash-wraith', 'bridge-troll', 'ember-sentinel'];
  const results = [];

  for (const id of ids) {
    const s = enemySprite(id, 'front', 0);
    results.push({ id, w: s.width, h: s.height, frames: s.frames, pixels: countPixels(s.canvas) });
  }
  for (const f of [0, 1, 2, 3]) {
    const s = enemySprite('hollow-warden', 'front', f);
    results.push({ id: `warden-f${f}`, w: s.width, h: s.height, frames: s.frames, pixels: countPixels(s.canvas) });
  }
  for (const dir of ['front', 'back', 'left', 'right']) {
    const s = enemySprite('compact-soldier', dir, 0);
    results.push({ id: `soldier-${dir}`, w: s.width, h: s.height, frames: s.frames, pixels: countPixels(s.canvas) });
  }

  console.log('PROBE:', JSON.stringify(results));
  window.__probe = { done: true, result: JSON.stringify(results) };
  return { scene: null, camera: null, update() {}, dispose() {} };
}

function countPixels(canvas) {
  const g = canvas.getContext('2d');
  const d = g.getImageData(0, 0, canvas.width, canvas.height);
  let nonEmpty = 0;
  const colors = new Map();
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i + 3] > 0) {
      nonEmpty++;
      const key = `${d.data[i]},${d.data[i+1]},${d.data[i+2]}`;
      colors.set(key, (colors.get(key) || 0) + 1);
    }
  }
  const top = [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([c, n]) => `${c}(${n})`);
  return `nonEmpty=${nonEmpty} top=${top.join(' ')}`;
}