// m-audio-tracks-town — T3 Redwells town, AUDIO.md §Tracks T3 verbatim.
export default {
  bpm: 96,
  key: 'G major',
  loop: true,
  durations: { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 },
  melody: [
    'G4 e, A4 e, B4 q, D5 q, B4 e, A4 e',
    'E4 e, F4 e, G4 q, B4 q, G4 e, F4 e',
    'C4 e, D4 e, E4 q, G4 q, E4 e, D4 e',
    'D4 e, E4 e, F4 q, A4 q, F4 e, E4 e',
    'G4 e, A4 e, B4 q, D5 q, B4 e, A4 e',
    'C4 e, D4 e, E4 q, G4 q, E4 e, D4 e',
    'D4 e, E4 e, F4 q, A4 q, F4 e, E4 e',
    'E4 e, F4 e, G4 q, B4 q, G4 e, F4 e',
  ],
  parts: [
    { instrument: 'lute', bars: [
      'G4 e, A4 e, B4 q, D5 q, B4 e, A4 e',
      'E4 e, F4 e, G4 q, B4 q, G4 e, F4 e',
      'C4 e, D4 e, E4 q, G4 q, E4 e, D4 e',
      'D4 e, E4 e, F4 q, A4 q, F4 e, E4 e',
      'G4 e, A4 e, B4 q, D5 q, B4 e, A4 e',
      'C4 e, D4 e, E4 q, G4 q, E4 e, D4 e',
      'D4 e, E4 e, F4 q, A4 q, F4 e, E4 e',
      'E4 e, F4 e, G4 q, B4 q, G4 e, F4 e',
    ]},
    { instrument: 'lute', bars: [
      'G5 e, F5 e, E5 q, D5 q, B4 e, A4 e',
      'E5 e, D5 e, C5 q, B4 q, G4 e, F4 e',
      'C5 e, B4 e, A4 q, G4 q, E4 e, D4 e',
      'D5 e, C5 e, B4 q, A4 q, F4 e, E4 e',
      'G5 e, F5 e, E5 q, D5 q, B4 e, A4 e',
      'E5 e, D5 e, C5 q, B4 q, G4 e, F4 e',
      'D5 e, C5 e, B4 q, A4 q, F4 e, E4 e',
      'E5 e, D5 e, C5 q, B4 q, G4 e, F4 e',
    ]},
    { instrument: 'pizzicato', bars: [
      'G2+F3+B3 h, D3+D3+F#3 h',
      'E2+E3+G3 h, C3+G3+E4 h',
      'C3+E3+G3 h, D3+D3+F#3 h',
      'G2+B3+D4 h, E3+G3+E4 h',
      'G2+F3+B3 h, D3+D3+F#3 h',
      'C3+E3+G3 h, D3+D3+F#3 h',
      'G2+B3+D4 h, E3+G3+E4 h',
      'E2+E3+G3 h, C3+G3+E4 h',
    ]},
    { instrument: 'pizzicato', bars: [
      'G2 q, D2 q, G2 q, D2 q',
      'C2 q, G2 q, D2 q, E2 q',
    ]},
    { instrument: 'cello-low-strings', bars: [
      'B3 w, B3 w, G3 w, A3 w, B3 w, G3 w, A3 w, B3 w',
    ]},
    { instrument: 'warm-strings', bars: [
      'G2+F3+B3 w, D3+D3+F#3 w, C3+E3+G3 w, D3+D3+F#3 w',
      'G2+F3+B3 w, C3+E3+G3 w, D3+D3+F#3 w, E2+E3+G3 w',
    ]},
    { instrument: 'snare', steps: [
      '....x.......x...',
      '....x.......x...',
    ]},
  ],
};