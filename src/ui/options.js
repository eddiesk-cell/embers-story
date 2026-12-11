// m-ui-options — settings panel: volume sliders + text speed (AUDIO "Levels and Ducking").
// openOptions(layer) -> Promise<Settings>, resolved on close/confirm.
// AUDIO: master 0.0-1.0 default 0.8, music 0.7, sfx 0.8, ui 0.9, ambience 0.6.
// ARCHITECTURE game state: settings { volume: 0.8, sfxVolume: 0.8, speed: 1 }.
// ART §9: 9-slice panel via frames.js; §10 font, paper text, 1 px ink shadow.
// One pixelated canvas; UI drawn at 2x screen scale.
import { frame } from './frames.js';
import { drawText } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { musicSynth, setMusicLevels } from '../audio/tracks/index.js';

// Push the chosen levels to the one shared synth, so the sound changes as the slider moves.
// Divides each slider by its default so that at defaults the multipliers are 1.0 and the
// untouched game and the game after opening Options play at the same loudness.
function applyLevels() {
  const s = musicSynth();
  setMusicLevels({
    musicVolume: last.musicVolume / 0.7,
    sfxVolume: last.sfxVolume / 0.8,
    uiVolume: last.uiVolume / 0.9,
    ambienceVolume: last.ambienceVolume / 0.6,
  });
  s.setVolume?.(last.volume / 0.8);
}

// AUDIO "Levels and Ducking": five sliders, these defaults, 0.0-1.0 each.
export const VOLUME_SLIDERS = [
  { key: 'volume', label: 'MASTER', value: 0.8 },
  { key: 'musicVolume', label: 'MUSIC', value: 0.7 },
  { key: 'sfxVolume', label: 'SFX', value: 0.8 },
  { key: 'uiVolume', label: 'UI', value: 0.9 },
  { key: 'ambienceVolume', label: 'AMBIENCE', value: 0.6 },
];
// Typewriter is 30 ms/char at speed 1 (ART §10); speed 1-3 scales it.
const SPEEDS = ['Slow', 'Normal', 'Fast'];
const SPEED_MS = [30, 15, 10];
const S = 2;
const TRACK_W = 120, TRACK_H = 8;
const W = 264, H = 30 + VOLUME_SLIDERS.length * 16 + 16 + 8;

// The values chosen last time the Options screen was open, so it reopens showing them.
const last = Object.fromEntries(VOLUME_SLIDERS.map((s) => [s.key, s.value]));

export async function openOptions(layer) {
  const settings = { ...last };
  const values = VOLUME_SLIDERS.map((s) => settings[s.key]);
  let sel = 0, resolve = null;

  const canvas = document.createElement('canvas');
  canvas.width = (W + 6) * S; canvas.height = (H + 6) * S;
  Object.assign(canvas.style, {
    position: 'absolute', left: '50%', top: '50%',
    transform: 'translate(-50%, -50%)', imageRendering: 'pixelated',
    width: `${(W + 6) * S}px`, height: `${(H + 6) * S}px`,
  });
  layer.appendChild(canvas);
  const g = canvas.getContext('2d');

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    frame(g, 2 * S, 2 * S, W, H, 'OPTIONS', 'panel');
    g.scale(S, S);
    VOLUME_SLIDERS.forEach((s, i) => {
      const y = 28 + i * 16;
      drawText(g, s.label, 10, y, { colour: i === sel ? PALETTE['gold-light'] : PALETTE.paper, scale: 1, shadow: true });
      g.fillStyle = PALETTE.ink;
      g.fillRect(98, y, TRACK_W, TRACK_H);
      const v = values[i];
      g.fillStyle = PALETTE.gold;
      g.fillRect(98, y, Math.round(TRACK_W * v), TRACK_H);
      g.fillStyle = PALETTE.paper;
      g.fillRect(98 + Math.round(TRACK_W * v) - 2, y - 2, 4, TRACK_H + 4);
      drawText(g, `${Math.round(v * 100)}%`, 226, y, { colour: PALETTE.paper, scale: 1, shadow: true });
    });
    const sy = 28 + VOLUME_SLIDERS.length * 16;
    drawText(g, 'TEXT SPEED', 10, sy, { colour: sel === VOLUME_SLIDERS.length ? PALETTE['gold-light'] : PALETTE.paper, scale: 1, shadow: true });
    SPEEDS.forEach((word, i) => {
      const x = 98 + i * 56;
      const chosen = sel === VOLUME_SLIDERS.length && i === settings.speed - 1;
      drawText(g, word, x, sy, { colour: chosen ? PALETTE.gold : PALETTE['stone-light'], scale: 1, shadow: true });
    });
  }

  function apply() {
    for (let i = 0; i < VOLUME_SLIDERS.length; i++) last[VOLUME_SLIDERS[i].key] = values[i];
    applyLevels();
  }

  function key(e) {
    const n = VOLUME_SLIDERS.length;
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { done(); return; }
    if (e.key === 'ArrowDown') sel = (sel + 1) % (n + 1);
    else if (e.key === 'ArrowUp') sel = (sel + n) % (n + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const d = e.key === 'ArrowRight' ? 0.05 : -0.05;
      if (sel < n) values[sel] = Math.max(0, Math.min(1, values[sel] + d));
      else {
        settings.speed = Math.max(1, Math.min(SPEEDS.length, settings.speed + (e.key === 'ArrowRight' ? 1 : -1)));
      }
      if (sel < n) apply();
    } else return;
    e.preventDefault();
    draw();
  }

  function done() {
    Object.assign(settings, Object.fromEntries(VOLUME_SLIDERS.map((s, i) => [s.key, values[i]])));
    Object.assign(last, settings);
    apply();
    resolve?.(settings);
    canvas.remove();
    window.removeEventListener('keydown', key, true);
  }

  apply();
  draw();
  window.addEventListener('keydown', key, true);
  return new Promise((r) => { resolve = r; });
}