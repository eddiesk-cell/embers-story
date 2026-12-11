// m-audio-tracks-boss — T6 Hollow Warden boss theme, AUDIO.md §Tracks T6 verbatim.
// Form: A (8) + B (8) + A'' (8) = 24 bars, seamless loop. 132 BPM, C minor.

const A_MEL = [
  'C4 e, G4 e, Eb4 e, G4 e, Ab4 q, G4 q',
  'C4 e, Eb4 e, G4 e, Ab4 e, G4 q, Eb4 q',
  'Ab4 e, C5 e, Bb4 e, Bb4 e, Ab4 q, G4 q',
  'C4 h, Eb4 q, G4 q',
  'C4 e, Ab4 e, Eb4 e, G4 e, Ab4 q, G4 q',
  'C4 e, Eb4 e, F4 e, G4 e, Ab4 q, F4 q',
  'Bb4 e, F4 e, G4 e, F4 e, Eb4 q, D4 q',
  'C4 h, G3 q, C4 q',
];

const B_MEL = [
  'C5 e, G4 e, Ab4 e, G4 e, F4 q, Eb4 q',
  'Bb4 e, C5 e, D5 e, Eb5 e, D5 e, C5 e, Bb4 q',
  'Eb5 e, Ab4 e, C5 e, Bb4 e, Ab4 q, G4 q',
  'D5 h, C5 q, Bb4 q',
  'C5 e, G4 e, Ab4 e, G4 e, F4 q, Eb4 q',
  'Bb4 e, C5 e, D5 e, Eb5 e, D5 e, C5 e, Bb4 q',
  'Eb5 e, Ab4 e, C5 e, Bb4 e, Ab4 q, G4 q',
  'D5 h, C5 q, Bb4 q',
];

const CNT_MEL = [
  'C3 e, G2 e, C3 e, G2 e, Eb3 e, G2 e, Eb3 e, G2 e',
  'Ab2 e, Eb2 e, Ab2 e, Eb2 e, Bb2 e, Eb2 e, Bb2 e, Eb2 e',
  'Eb3 e, G2 e, Eb3 e, G2 e, G3 e, Bb2 e, G3 e, Bb2 e',
  'F3 h, D3 q, Bb2 q',
  'C3 e, G2 e, C3 e, G2 e, Eb3 e, G2 e, Eb3 e, G2 e',
  'Ab2 e, Eb2 e, Ab2 e, Eb2 e, Bb2 e, Eb2 e, Bb2 e, Eb2 e',
  'Eb3 e, G2 e, Eb3 e, G2 e, G3 e, Bb2 e, G3 e, Bb2 e',
  'F3 h, D3 q, Bb2 q',
];

const OST = [
  'C3 e, C3 e, C3 e, C3 e, Eb3 e, Eb3 e, Eb3 e, Eb3 e',
  'Ab2 e, Ab2 e, Ab2 e, Ab2 e, Bb2 e, Bb2 e, Bb2 e, Bb2 e',
  'Eb3 e, Eb3 e, Eb3 e, Eb3 e, F3 e, F3 e, F3 e, F3 e',
  'Bb2 e, Bb2 e, Bb2 e, Bb2 e, D3 e, D3 e, D3 e, D3 e',
  'C3 e, C3 e, C3 e, C3 e, Eb3 e, Eb3 e, Eb3 e, Eb3 e',
  'Ab2 e, Ab2 e, Ab2 e, Ab2 e, Bb2 e, Bb2 e, Bb2 e, Bb2 e',
  'Eb3 e, Eb3 e, Eb3 e, Eb3 e, F3 e, F3 e, F3 e, F3 e',
  'Bb2 e, Bb2 e, Bb2 e, Bb2 e, D3 e, D3 e, F3 e, F3 e',
];

const BASS = [
  'C2 q, C2 q, Eb2 q, Eb2 q',
  'Ab2 q, Ab2 q, Bb2 q, Bb2 q',
  'Eb2 q, Eb2 q, F2 q, F2 q',
  'Bb2 q, Bb2 q, D3 q, D3 q',
  'C2 q, C2 q, Eb2 q, Eb2 q',
  'Ab2 q, Ab2 q, Bb2 q, Bb2 q',
  'Eb2 q, Eb2 q, F2 q, F2 q',
  'Bb2 q, D3 q, F3 q, G3 q',
];

const CHORDS = [
  'C3+Eb3+G3 h, C3+Eb3+G3 h',
  'C3+Eb3+G3 h, C3+Eb3+G3 h',
  'Ab2+C3+Eb3 h, Ab2+C3+Eb3 h',
  'Ab2+C3+Eb3 h, Ab2+C3+Eb3 h',
  'Eb2+G2+Bb2 h, Eb2+G2+Bb2 h',
  'Eb2+G2+Bb2 h, Eb2+G2+Bb2 h',
  'Bb2+D3+F3 h, Bb2+D3+F3 h',
  'Bb2+D3+F3 h, Bb2+D3+F3 h',
];

const REST8 = Array(8).fill('r w');
const KICK = 'x...x...x...x...';
const BACKBEAT = '....x.......x...';
const HAT = 'x.x.x.x.x.x.x.x.';

const HORN_A = A_MEL.map(bar =>
  bar.split(',').map(tok => {
    const m = /^([A-G][#b]?)(\d)\s+([sedqhw])$/.exec(tok.trim());
    return m ? `${m[1]}${+m[2] - 1} ${m[3]}` : tok;
  }).join(', ')
);
const HORN_B = Array(8).fill('r w');
const HORN_AA = HORN_A;

const CHOIR = [
  'r w', 'r w', 'r w', 'r w', 'r w', 'r w', 'r w', 'r w',
  'C4+Eb4+G4 w', 'C4+Eb4+G4 w',
  'Ab3+C4+Eb4 w', 'Ab3+C4+Eb4 w',
  'Eb4+G4+Bb4 w', 'Eb4+G4+Bb4 w',
  'Bb3+D4+F4 w', 'Bb3+D4+F4 w',
  'r w', 'r w', 'r w', 'r w', 'r w', 'r w', 'r w', 'r w',
];

export const BOSS = {
  bpm: 132,
  key: 'C minor',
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
    { instrument: 'soft-horn', bars: [...HORN_A, ...HORN_B, ...HORN_AA] },
    { instrument: 'choir-ah', bars: CHOIR },
    { instrument: 'snare', steps: Array(24).fill(BACKBEAT) },
    { instrument: 'timpani', steps: Array(24).fill(KICK) },
    { instrument: 'cymbal', steps: Array(24).fill(HAT) },
  ],
};

export default BOSS;