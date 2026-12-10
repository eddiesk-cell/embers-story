// m-audio-tracks-battle — T5 Standard battle, AUDIO.md §Tracks T5 verbatim.
// Form: A (8) + B (8) + A' (8) = 24 bars, seamless loop.
const A_MEL = [
  'D4 e, D4 e, F4 e, F4 e, A4 q, G4 e, F4 e',
  'D4 e, D4 e, F4 e, F4 e, A4 q, Bb4 q',
  'Bb4 e, Bb4 e, C5 e, C5 e, D5 q, C5 e, Bb4 e',
  'F4 q, E4 q, D4 q, C4 q',
  'D4 e, D4 e, F4 e, F4 e, A4 q, G4 e, F4 e',
  'F4 q, G4 q, A4 q, Bb4 q',
  'C5 e, C5 e, Bb4 e, Bb4 e, A4 q, G4 e, F4 e',
  'D4 h, A3 q, D4 q',
];
const B_MEL = [
  'D5 e, C5 e, Bb4 e, A4 q, G4 q, F4 e',
  'C5 e, D5 e, E5 e, F5 e, E5 e, D5 e, C5 q',
  'F5 e, E5 e, D5 q, C5 q, Bb4 e, D5 e',
  'E5 q, D5 q, C5 q, Bb4 q',
  'D5 e, C5 e, Bb4 e, A4 q, G4 q, F4 e',
  'C5 e, D5 e, E5 e, F5 e, E5 e, D5 e, C5 q',
  'F5 e, E5 e, D5 q, C5 q, Bb4 e, D5 e',
  'E5 h, D5 q, C5 q',
];
const CNT_MEL = [
  'D3 e, A2 e, D3 e, A2 e, D3 e, A2 e, F3 e, A2 e',
  'C3 e, G2 e, C3 e, G2 e, C3 e, G2 e, E3 e, G2 e',
  'F3 e, A2 e, F3 e, A2 e, F3 e, A2 e, A3 e, C3 e',
  'G3 q, E3 q, C3 q, E3 q',
  'D3 e, A2 e, D3 e, A2 e, D3 e, A2 e, F3 e, A2 e',
  'C3 e, G2 e, C3 e, G2 e, C3 e, G2 e, E3 e, G2 e',
  'F3 e, A2 e, F3 e, A2 e, F3 e, A2 e, A3 e, C3 e',
  'G3 h, E3 q, C3 q',
];
const OST = [
  'D3 e, D3 e, D3 e, D3 e, F3 e, F3 e, F3 e, F3 e',
  'Bb2 e, Bb2 e, Bb2 e, Bb2 e, C3 e, C3 e, C3 e, C3 e',
  'F2 e, F2 e, F2 e, F2 e, G2 e, G2 e, G2 e, G2 e',
  'C3 e, C3 e, C3 e, C3 e, E3 e, E3 e, E3 e, E3 e',
  'D3 e, D3 e, D3 e, D3 e, F3 e, F3 e, F3 e, F3 e',
  'Bb2 e, Bb2 e, Bb2 e, Bb2 e, C3 e, C3 e, C3 e, C3 e',
  'F2 e, F2 e, F2 e, F2 e, G2 e, G2 e, G2 e, G2 e',
  'C3 e, C3 e, E3 e, E3 e, G3 e, G3 e, A3 e, A3 e',
];
const BASS = [
  'D2 q, D2 q, F2 q, F2 q',
  'Bb2 q, Bb2 q, C3 q, C3 q',
  'F2 q, F2 q, G2 q, G2 q',
  'C3 q, C3 q, E3 q, E3 q',
  'D2 q, D2 q, F2 q, F2 q',
  'Bb2 q, Bb2 q, C3 q, C3 q',
  'F2 q, F2 q, G2 q, G2 q',
  'C3 q, E3 q, G3 q, Bb3 q',
];
const CHORDS = [
  'D3+F3+A3 h, D3+F3+A3 h',
  'Bb2+D3+F3 h, Bb2+D3+F3 h',
  'F2+A2+C3 h, F2+A2+C3 h',
  'C3+E3+G3 h, C3+E3+G3 h',
  'D3+F3+A3 h, D3+F3+A3 h',
  'Bb2+D3+F3 h, Bb2+D3+F3 h',
  'F2+A2+C3 h, F2+A2+C3 h',
  'C3+E3+G3 h, C3+E3+G3 h',
];
const REST8 = Array(8).fill('r w');
const BACKBEAT = '....x.......x...';
const EMPTY16 = '................';

export const BATTLE = {
  bpm: 120,
  key: 'D minor',
  loop: true,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody: A_MEL,
  parts: [
    { instrument: 'flute', bars: [...A_MEL, ...B_MEL, ...A_MEL] },
    { instrument: 'brass-stab', bars: [...CHORDS, ...CHORDS, ...CHORDS] },
    { instrument: 'pizzicato', bars: [...OST, ...REST8, ...OST] },
    { instrument: 'lute', bars: [...REST8, ...OST, ...REST8] },
    { instrument: 'cello-low-strings', bars: [...REST8, ...CNT_MEL, ...REST8] },
    { instrument: 'low-drone', bars: [...BASS, ...BASS, ...BASS] },
    { instrument: 'snare', steps: [...Array(8).fill(BACKBEAT), ...Array(8).fill(EMPTY16), ...Array(8).fill(BACKBEAT)] },
    { instrument: 'timpani', steps: [...Array(8).fill(EMPTY16), ...Array(16).fill(BACKBEAT)] },
  ],
};

export default BATTLE;