// m-audio-tracks-worldmap — T4 World map travel theme, AUDIO.md §Tracks T4 verbatim.
const melodyA = [
  'E4 q, F#4 q, G4 q, A4 q',
  'A4 q, B4 q, C5 q, D5 q',
  'C5 q, D5 q, E5 q, F#5 q',
  'B4 q, C5 q, D5 q, E5 q',
  'E4 q, F#4 q, G4 q, A4 q',
  'C5 q, D5 q, E5 q, F#5 q',
  'G4 q, A4 q, B4 q, C5 q',
  'B4 q, C5 q, D5 q, E5 q',
];
const melodyB = [
  'E5 q, F#5 q, G5 q, A5 q',
  'A5 q, B5 q, C6 q, D6 q',
  'C6 q, D6 q, E6 q, F#6 q',
  'B5 q, C6 q, D6 q, E6 q',
  'E5 q, F#5 q, G5 q, A5 q',
  'C6 q, D6 q, E6 q, F#6 q',
  'G5 q, A5 q, B5 q, C6 q',
  'B5 q, C6 q, D6 q, E6 q',
];
const drone = ['E2 w', 'A2 w', 'C3 w', 'B2 w', 'E2 w', 'C3 w', 'G2 w', 'B2 w'];
// Chord voicing: 4-note close position around C4, smoothest motion between chords.
const padA = [
  'E3+G3+B3+E4 w', 'A3+C4+E4+A4 w', 'C4+E4+G4+C5 w', 'B3+D#4+F#4+B4 w',
  'E3+G3+B3+E4 w', 'C4+E4+G4+C5 w', 'G3+B3+D4+G4 w', 'B3+D#4+F#4+B4 w',
];
const padB = ['E3+G3+B3+E4 w','A3+C4+E4+A4 w','C4+E4+G4+C5 w','B3+D#4+F#4+B4 w','E3+G3+B3+E4 w','C4+E4+G4+C5 w','G3+B3+D4+G4 w','B3+D#4+F#4+B4 w'];
const rests = Array(8).fill('r w');

export const WORLDMAP = {
  bpm: 84,
  key: 'E minor',
  loop: true,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody: [...melodyA, ...melodyB],
  parts: [
    { instrument: 'flute', bars: [...melodyA, ...melodyB] },
    { instrument: 'low-drone', bars: [...drone, ...rests] },
    // shortcut: harp arpeggios written as a 4-note chord per bar rather than per-note; upgrade if sequencer gains an arpeggio primitive.
    { instrument: 'harp', bars: [...padA, ...padB] },
    { instrument: 'cello-low-strings', bars: ['E4 w', 'A3 w', 'G4 w', 'F#4 w', 'E4 w', 'G4 w', 'D4 w', 'F#4 w', ...rests] },
    { instrument: 'warm-strings', bars: [...rests, ...padB] },
    // Cymbal swell every 4 bars across the 16.
    { instrument: 'cymbal', steps: [
      '................', '................', '................', 'x...............',
      '................', '................', '................', 'x...............',
      '................', '................', '................', 'x...............',
      '................', '................', '................', 'x...............',
    ] },
  ],
};

export default WORLDMAP;