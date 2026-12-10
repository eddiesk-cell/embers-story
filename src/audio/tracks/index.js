// m-audio-tracks-index — Track registry and playback API. ARCHITECTURE §src/audio.
// AUDIO §Tracks: eight tracks T1–T8, IDs TITLE..DEFEAT.
import { createSequencer } from '../sequencer.js';
import { TITLE } from './title.js';
import { STORY } from './story.js';
import { TOWN } from './town.js';
import { WORLDMAP } from './worldmap.js';
import { BATTLE } from './battle.js';
import { BOSS } from './boss.js';
import { VICTORY } from './victory.js';
import { DEFEAT } from './defeat.js';

export const TRACKS = new Map([
  ['TITLE', TITLE],
  ['STORY', STORY],
  ['TOWN', TOWN],
  ['WORLDMAP', WORLDMAP],
  ['BATTLE', BATTLE],
  ['BOSS', BOSS],
  ['VICTORY', VICTORY],
  ['DEFEAT', DEFEAT],
]);

// shortcut: sequencer built lazily; createSequencer only touches synth.ctx at play/stop time.
// Upgrade trigger: if a shared synth/mixer arrives, inject it here instead.
let seq = null;
let current = null;
const getSeq = () => seq || (seq = createSequencer({ ctx: { currentTime: 0 }, play() {} }));

export function playTrack(id) {
  const track = TRACKS.get(id);
  if (!track) return current;
  getSeq().play(track);
  current = id;
  return id;
}

export function stopTrack() {
  try { getSeq().stop(); } catch {}
  current = null;
}