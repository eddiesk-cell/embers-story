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
import { createSynth } from '../synth.js';
import { useSynth } from '../sfx.js';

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

// One real synth, shared with sfx, in the browser; a silent stub under node (no AudioContext).
let synth = null, seq = null, current = null, levels = null;
const getSeq = () => {
  if (seq) return seq;
  if (typeof AudioContext === 'undefined') synth = { ctx: { currentTime: 0 }, play() {} };
  else { synth = createSynth(new AudioContext()); useSynth(synth); }
  return (seq = createSequencer(synth));
};

export function playTrack(id) {
  const track = TRACKS.get(id);
  if (!track || id === current) return current;
  const s = getSeq();
  synth.ctx.resume?.(); // browsers start audio suspended until a key or click
  s.stop();
  s.play(track);
  if (levels) synth.setLevels?.(levels); // keep the chosen volumes across the track change
  current = id;
  return id;
}

export function stopTrack() {
  if (seq) seq.stop();
  synth.releaseAll?.();
  current = null;
}

export const musicSynth = () => (getSeq(), synth); // the options screen sets volumes on it

// The Options screen calls this with the chosen parts; kept and replayed on every track.
export function setMusicLevels(l) {
  levels = l;
  const s = musicSynth();
  s.setLevels?.(l);
}