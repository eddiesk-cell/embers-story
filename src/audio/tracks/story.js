// m-audio-tracks-story — T2 Story (Sorrow), AUDIO.md §Tracks verbatim.
const melody = [
  'A4 h, G4 q, F4 e, E4 e',
  'F4 h, E4 q, D4 e, C4 e',
  'C4 h, B3 q, A3 e, G3 e',
  'E4 h, D4 q, C4 e, B3 e',
  'A4 h, G4 q, F4 e, E4 e',
  'E4 h, D4 q, C4 e, B3 e',
  'A5 h, G5 q, F5 e, E5 e',
  'F5 h, E5 q, D5 e, C5 e',
  'C5 h, B4 q, A4 e, G4 e',
  'B5 h, A5 q, G5 e, F5 e',
  'A5 h, G5 q, F5 e, E5 e',
  'E5 h, D5 q, C5 e, B4 e',
];
const drone = ['A2 w', 'F2 w', 'C3 w', 'G2 w', 'A2 w', 'E2 w'];
const triads = ['A3+C4+E4 w', 'F3+A3+C4 w', 'C4+E4+G4 w', 'G3+B3+D4 w', 'A3+C4+E4 w', 'E3+G3+B3 w'];
const choirTriads = ['A4+C5+E5 w', 'F4+A4+C5 w', 'C5+E5+G5 w', 'G4+B4+D5 w', 'A4+C5+E5 w', 'E4+G4+B4 w'];

export const STORY = {
  bpm: 60,
  key: 'A minor',
  loop: true,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody,
  parts: [
    { instrument: 'flute', bars: melody },
    { instrument: 'low-drone', bars: [...drone, ...drone] },
    { instrument: 'warm-strings', bars: [...triads, ...triads] },
    { instrument: 'choir-ah', bars: ['r w', 'r w', 'r w', 'r w', 'r w', 'r w', ...choirTriads] },
  ],
};

export default STORY;