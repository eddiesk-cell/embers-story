// m-audio-tracks-victory — T7 Victory Fanfare, AUDIO.md §Tracks T7 verbatim.
// One-shot (4 bars), no loop. 108 BPM, G major.
// Instrumentation: brass stabs (chords), bells (melody), snare (roll on beat 4), cymbal swell (bar 3).
// Chord progression: G — C — D — G

const melody = [
  'G4 q, B4 q, D5 q, G5 q',
  'C5 q, E5 q, G5 q, C6 q',
  'D5 q, F#5 q, A5 q, D6 q',
  'G5 h, D5 q, B4 q',
];

const bass = [
  'G2 q, C3 q, D2 q, G2 q',
  'G2 q, C3 q, D2 q, G2 q',
  'D2 q, G2 q, A2 q, D2 q',
  'G2 q, D2 q, B2 q, G2 q',
];

// Chord progression G-C-D-G: brass stabs, one chord per bar (half-note stabs, stinger)
const brassChords = [
  'G3+B3+D4 h, C4+E4+G4 h',
  'G3+B3+D4 h, C4+E4+G4 h',
  'D4+F#4+A4 h, G3+B3+D4 h',
  'G3+B3+D4 h, B3+D4+F#4 h',
];

// Snare roll on beat 4 every bar (16-step grid: beat 4 = steps 12-15)
const snareSteps = [
  '............xxxx',
  '............xxxx',
  '............xxxx',
  '............xxxx',
];

// Cymbal swell bar 3 only: single long hit on beat 1
const cymbalSteps = [
  'x...............',
  'x...............',
  'x...............',
  'x...............',
];

export const VICTORY = {
  bpm: 108,
  key: 'G major',
  loop: false,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody,
  parts: [
    { instrument: 'bells', bars: melody },
    { instrument: 'brass-stab', bars: brassChords },
    { instrument: 'low-drone', bars: bass },
    { instrument: 'snare', steps: snareSteps },
    { instrument: 'cymbal', steps: cymbalSteps },
  ],
};

export default VICTORY;