// m-audio-tracks-town — T3 Redwells town, AUDIO.md §Tracks T3 verbatim.
// Form: A (8 bars) + B (8 bars), seamless loop. 96 BPM, G major.

const A_MEL = [
  'G4 e, A4 e, B4 q, D5 q, B4 e, A4 e',
  'E4 e, F#4 e, G4 q, B4 q, G4 e, F#4 e',
  'C4 e, D4 e, E4 q, G4 q, E4 e, D4 e',
  'D4 e, E4 e, F#4 q, A4 q, F#4 e, E4 e',
  'G4 e, A4 e, B4 q, D5 q, B4 e, A4 e',
  'C4 e, D4 e, E4 q, G4 q, E4 e, D4 e',
  'D4 e, E4 e, F#4 q, A4 q, F#4 e, E4 e',
  'E4 e, F#4 e, G4 q, B4 q, G4 e, F#4 e',
];
const B_MEL = [
  'G5 e, F#5 e, E5 q, D5 q, B4 e, A4 e',
  'E5 e, D5 e, C5 q, B4 q, G4 e, F#4 e',
  'C5 e, B4 e, A4 q, G4 q, E4 e, D4 e',
  'D5 e, C5 e, B4 q, A4 q, F#4 e, E4 e',
  'G5 e, F#5 e, E5 q, D5 q, B4 e, A4 e',
  'E5 e, D5 e, C5 q, B4 q, G4 e, F#4 e',
  'D5 e, C5 e, B4 q, A4 q, F#4 e, E4 e',
  'E5 e, D5 e, C5 q, B4 q, G4 e, F#4 e',
];
const REST8 = Array(8).fill('r w');
const NOSTEP8 = Array(8).fill('................');
const BASS = {
  G: 'G2 q, D3 q, G2 q, D3 q',
  Em: 'E2 q, B2 q, E2 q, B2 q',
  C: 'C3 q, G2 q, C3 q, G2 q',
  D: 'D2 q, A2 q, D2 q, A2 q',
};
const PROG = ['G', 'Em', 'C', 'D', 'G', 'C', 'D', 'Em'];

export const TOWN = {
  bpm: 96,
  key: 'G major',
  loop: true,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody: [...A_MEL, ...B_MEL],
  parts: [
    { instrument: 'lute', bars: [...A_MEL, ...B_MEL] },
    { instrument: 'pizzicato', bars: [...PROG, ...PROG].map(c => BASS[c]) },
    { instrument: 'cello-low-strings', bars: [...['B3 w', 'G3 w', 'E3 w', 'F#3 w', 'B3 w', 'E3 w', 'F#3 w', 'G3 w'], ...REST8] },
    { instrument: 'warm-strings', bars: [...REST8, ...['G3+B3+D4 w', 'E3+G3+B3 w', 'C3+E3+G3 w', 'D3+F#3+A3 w', 'G3+B3+D4 w', 'C3+E3+G3 w', 'D3+F#3+A3 w', 'E3+G3+B3 w']] },
    { instrument: 'snare', steps: [...NOSTEP8, ...Array(8).fill('....x.......x...')] },
  ],
};