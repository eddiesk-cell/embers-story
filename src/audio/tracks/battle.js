// m-audio-tracks-battle — T5 Standard battle, AUDIO.md §Tracks T5 verbatim.
const melodyA = [
  'D4 e, D4 e, F4 e, F4 e, A4 q, G4 e, F4 e',
  'D4 e, D4 e, F4 e, F4 e, A4 q, Bb4 q',
  'Bb4 e, Bb4 e, C5 e, C5 e, D5 q, C5 e, Bb4 e',
  'F4 q, E4 q, D4 q, C4 q',
  'D4 e, D4 e, F4 e, F4 e, A4 q, G4 e, F4 e',
  'F4 q, G4 q, A4 q, Bb4 q',
  'C5 e, C5 e, Bb4 e, Bb4 e, A4 q, G4 e, F4 e',
  'D4 h, A3 q, D4 q',
];
const melodyB = [
  'D5 e, C5 e, Bb4 e, A4 q, G4 q, F4 q',
  'C5 e, D5 e, E5 e, F5 e, E5 e, D5 e, C5 q',
  'F5 e, E5 e, D5 q, C5 q, Bb4 e, D5 e',
  'E5 q, D5 q, C5 q, Bb4 q',
  'D5 e, C5 e, Bb4 e, A4 q, G4 q, F4 q',
  'C5 e, D5 e, E5 e, F5 e, E5 e, D5 e, C5 q',
  'F5 e, E5 e, D5 q, C5 q, Bb4 e, D5 e',
  'E5 h, D5 q, C5 q',
];
const counterB = [
  'D3 e, A2 e, D3 e, A2 e, D3 e, A2 e, F3 e, A2 e',
  'C3 e, G2 e, C3 e, G2 e, C3 e, G2 e, E3 e, G2 e',
  'F3 e, A2 e, F3 e, A2 e, F3 e, A2 e, A3 e, C3 e',
  'G3 q, E3 q, C3 q, E3 q',
  'D3 e, A2 e, D3 e, A2 e, D3 e, A2 e, F3 e, A2 e',
  'C3 e, G2 e, C3 e, G2 e, C3 e, G2 e, E3 e, G2 e',
  'F3 e, A2 e, F3 e, A2 e, F3 e, A2 e, A3 e, C3 e',
  'G3 h, E3 q, C3 q',
];
const ostinato = [
  'D3 e, D3 e, D3 e, D3 e, F3 e, F3 e, F3 e, F3 e',
  'Bb2 e, Bb2 e, Bb2 e, Bb2 e, C3 e, C3 e, C3 e, C3 e',
  'F2 e, F2 e, F2 e, F2 e, G2 e, G2 e, G2 e, G2 e',
  'C3 e, C3 e, C3 e, C3 e, E3 e, E3 e, E3 e, E3 e',
  'D3 e, D3 e, D3 e, D3 e, F3 e, F3 e, F3 e, F3 e',
  'Bb2 e, Bb2 e, Bb2 e, Bb2 e, C3 e, C3 e, C3 e, C3 e',
  'F2 e, F2 e, F2 e, F2 e, G2 e, G2 e, G2 e, G2 e',
  'C3 e, C3 e, E3 e, E3 e, G3 e, G3 e, A3 e, A3 e',
];
const bass = [
  'D2 q, D2 q, F2 q, F2 q',
  'Bb2 q, Bb2 q, C3 q, C3 q',
  'F2 q, F2 q, G2 q, G2 q',
  'C3 q, C3 q, E3 q, E3 q',
  'D2 q, D2 q, F2 q, F2 q',
  'Bb2 q, Bb2 q, C3 q, C3 q',
  'F2 q, F2 q, G2 q, G2 q',
  'C3 q, E3 q, G3 q, Bb3',
];
const chords = [
  'D3+F3+A3 h, D3+F3+A3 h',
  'Bb2+D3+F3 h, Bb2+D3+F3 h',
  'F2+A2+C3 h, F2+A2+C3 h',
  'C3+E3+G3 h, C3+E3+G3 h',
  'D3+F3+A3 h, D3+F3+A3 h',
  'Bb2+D3+F3 h, Bb2+D3+F3 h',
  'F2+A2+C3 h, F2+A2+C3 h',
  'C3+E3+G3 h, C3+E3+G3 h',
];
const kick = 'x...x...x...x...';
const snare = '....x.......x...';
const hat = 'x.x.x.x.x.x.x.x.';

export const BATTLE = {
  bpm: 120,
  key: 'D minor',
  loop: true,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody: melodyA,
  parts: [
    { instrument: 'brass-stab', bars: chords },
    { instrument: 'snare', steps: Array(24).fill(snare) },
    // shortcut: no kick patch in instruments.js; low-drone plays the kick grid. Upgrade if a kick patch is added.
    { instrument: 'low-drone', steps: Array(24).fill(kick) },
    // shortcut: no hat patch in instruments.js; snare plays the hat grid. Upgrade if a hat patch is added.
    { instrument: 'snare', steps: Array(24).fill(hat) },
    { instrument: 'timpani', steps: [
      '....x.......x...', '....x.......x...', '....x.......x...', '....x.......x...',
      '....x.......x...', '....x.......x...', '....x.......x...', '....x.......x...',
      '....x.......x...', '....x.......x...', '....x.......x...', '....x.......x...',
      '....x.......x...', '....x.......x...', '....x.......x...', '....x.......x...',
      '....x.......x...', '....x.......x...', '....x.......x...', '....x.......x...',
      'x.x.x.x.x.x.x.x.',
    ]},
    { instrument: 'flute', bars: melodyA },
    { instrument: 'cello-low-strings', bars: counterB },
    { instrument: 'pizzicato', bars: ostinato },
    { instrument: 'lute', bars: ostinato },
    { instrument: 'low-drone', bars: bass },
  ],
};

export default BATTLE;