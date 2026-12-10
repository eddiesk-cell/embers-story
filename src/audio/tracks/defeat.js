// m-audio-tracks-defeat — T8 Defeat jingle, AUDIO.md §Tracks T8 verbatim.
// One-shot (6 bars), no loop. 54 BPM, A minor.
// Instrumentation: warm strings pad (chords), low drone (root), choir "ah" (final sustain), soft horn (Ember Theme quote, ending).
// Chord progression: Am — F — Dm — E7 — Am — Am

const melody = [
  'A4 h, C4 q, E4 q',
  'F4 h, A3 q, C4 q',
  'D4 h, F3 q, A3 q',
  'E4 h, G3 q, B3 q',
  'A4 h, C4 q, E4 q',
  'A4 w',
];

// Bass line (low drone, whole notes)
const bass = [
  'A2 w',
  'F2 w',
  'D3 w',
  'E2 w',
  'A2 w',
  'A2 w',
];

// Warm strings pad chords: Am — F — Dm — E7 — Am — Am (close position, one per bar)
const chords = [
  'A3+C4+E4 h, A3+C4+E4 h',
  'F3+A3+C4 h, F3+A3+C4 h',
  'D3+F3+A3 h, D3+F3+A3 h',
  'E3+G#3+D4 h, E3+G#3+D4 h',
  'A3+C4+E4 h, A3+C4+E4 h',
  'A3+C4+E4 h, A3+C4+E4 h',
];

// Soft horn plays the Ember Theme quote ending (bars 5-6); silent before.
const horn = [
  'r w',
  'r w',
  'r w',
  'r w',
  'E4 h, C4 q, A4 q',
  'A4 w',
];

// Choir "ah" sustains the final chord (bar 6); silent before.
const choir = [
  'r w',
  'r w',
  'r w',
  'r w',
  'r w',
  'A4 w',
];

export const DEFEAT = {
  bpm: 54,
  key: 'A minor',
  loop: false,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody,
  parts: [
    { instrument: 'warm-strings', bars: chords },
    { instrument: 'low-drone', bars: bass },
    { instrument: 'choir', bars: choir },
    { instrument: 'soft-horn', bars: horn },
  ],
};

export default DEFEAT;