// m-audio-instruments — 14 instrument patches, AUDIO.md §Instruments verbatim.
const P = (o) => o;

export const INSTRUMENTS = [
  P({
    name: 'warm-strings', bus: 'music',
    voices: [
      { type: 'sawtooth', detune: -7, gain: 0.25 },
      { type: 'sawtooth', detune: 0, gain: 0.25 },
      { type: 'sawtooth', detune: 7, gain: 0.25 }
    ],
    filter: { type: 'lowpass', freq: 2200, Q: 1.0 },
    envelope: { attack: 0.35, decay: 0.15, sustain: 0.85, release: 0.5 },
    unison: 3, reverbSend: 0.4,
    fm: null, noise: null,
    vibrato: { rate: 5.5, depth: 8 }
  }),
  P({
    name: 'cello-low-strings', bus: 'music',
    voices: [
      { type: 'sawtooth', detune: -5, gain: 0.3 },
      { type: 'sawtooth', detune: 0, gain: 0.3 },
      { type: 'sawtooth', detune: 5, gain: 0.3 }
    ],
    filter: { type: 'lowpass', freq: 800, Q: 1.5 },
    envelope: { attack: 0.25, decay: 0.2, sustain: 0.8, release: 0.4 },
    unison: 3, reverbSend: 0.35,
    fm: null, noise: null,
    vibrato: { rate: 5.5, depth: 8 }
  }),
  P({
    name: 'soft-horn', bus: 'music',
    voices: [
      { type: 'sawtooth', detune: -4, gain: 0.25 },
      { type: 'sawtooth', detune: 0, gain: 0.25 }
    ],
    filter: { type: 'lowpass', freq: 1200, Q: 1.2 },
    envelope: { attack: 0.4, decay: 0.2, sustain: 0.85, release: 0.5 },
    unison: 2, reverbSend: 0.4,
    fm: null, noise: null,
    vibrato: { rate: 5.5, depth: 6 }
  }),
  P({
    name: 'pizzicato', bus: 'music',
    voices: [{ type: 'triangle', detune: 0, gain: 0.4 }],
    filter: { type: 'bandpass', freq: 800, Q: 2.5 },
    envelope: { attack: 0.005, decay: 0.15, sustain: 0.0, release: 0.03 },
    unison: 1, reverbSend: 0.15,
    fm: null, noise: null
  }),
  P({
    name: 'flute', bus: 'music',
    voices: [
      { type: 'sine', detune: 0, gain: 0.5 },
      { type: 'sine', detune: 1200, gain: 0.05 }
    ],
    filter: { type: 'lowpass', freq: 4000, Q: 0.7 },
    envelope: { attack: 0.08, decay: 0.1, sustain: 0.9, release: 0.2 },
    unison: 1, reverbSend: 0.25,
    fm: { ratio: 2.0, index: 8 }, noise: null,
    vibrato: { rate: 5.5, depth: 8 }
  }),
  P({
    name: 'harp', bus: 'music',
    voices: [{ type: 'sine', detune: 0, gain: 0.4 }],
    filter: { type: 'lowpass', freq: 6000, Q: 0.5 },
    envelope: { attack: 0.01, decay: 0.6, sustain: 0.0, release: 0.03 },
    unison: 1, reverbSend: 0.3,
    fm: { ratio: 3.0, index: 15 }, noise: null
  }),
  P({
    name: 'brass-stab', bus: 'music',
    voices: [
      { type: 'sawtooth', detune: -5, gain: 0.3 },
      { type: 'sawtooth', detune: 0, gain: 0.3 },
      { type: 'square', detune: 5, gain: 0.2 }
    ],
    filter: { type: 'lowpass', freq: 3500, Q: 1.5 },
    envelope: { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.15 },
    unison: 3, reverbSend: 0.2,
    fm: null, noise: null
  }),
  P({
    name: 'choir-ah', bus: 'music',
    voices: [
      { type: 'sawtooth', detune: -12, gain: 0.2 },
      { type: 'sawtooth', detune: 0, gain: 0.2 },
      { type: 'sawtooth', detune: 12, gain: 0.2 }
    ],
    filter: { type: 'bandpass', freq: 730, Q: 4.0 },
    formants: [
      { type: 'bandpass', freq: 730, Q: 4.0, gain: 1.0 },
      { type: 'bandpass', freq: 1090, Q: 5.0, gain: 0.7 },
      { type: 'bandpass', freq: 2440, Q: 6.0, gain: 0.5 }
    ],
    envelope: { attack: 0.4, decay: 0.2, sustain: 0.8, release: 0.6 },
    unison: 3, reverbSend: 0.5,
    fm: null, noise: null,
    vibrato: { rate: 5.5, depth: 8 }
  }),
  P({
    name: 'timpani', bus: 'music',
    voices: [{ type: 'sine', detune: 0, gain: 0.6 }],
    filter: { type: 'lowpass', freq: 200, Q: 2.0 },
    envelope: { attack: 0.01, decay: 0.5, sustain: 0.0, release: 0.03 },
    unison: 1, reverbSend: 0.3,
    fm: { ratio: 1.5, index: 20 }, noise: null
  }),
  P({
    name: 'snare', bus: 'music',
    voices: [{ type: 'noise', gain: 0.5 }],
    filter: { type: 'highpass', freq: 400, Q: 1.0 },
    envelope: { attack: 0.002, decay: 0.08, sustain: 0.0, release: 0.03 },
    unison: 1, reverbSend: 0.2,
    fm: null, noise: { type: 'white' }
  }),
  P({
    name: 'cymbal', bus: 'music',
    voices: [{ type: 'noise', gain: 0.4 }],
    filter: { type: 'highpass', freq: 6000, Q: 0.8 },
    envelope: { attack: 0.8, decay: 0.3, sustain: 0.7, release: 0.5 },
    unison: 1, reverbSend: 0.4,
    fm: null, noise: { type: 'white' }
  }),
  P({
    name: 'bells', bus: 'music',
    voices: [{ type: 'sine', detune: 0, gain: 0.3 }],
    filter: { type: 'bandpass', freq: 2000, Q: 8.0 },
    envelope: { attack: 0.005, decay: 1.5, sustain: 0.0, release: 0.03 },
    unison: 1, reverbSend: 0.5,
    fm: { ratio: 3.5, index: 25 }, noise: null
  }),
  P({
    name: 'lute', bus: 'music',
    voices: [{ type: 'triangle', detune: 0, gain: 0.35 }],
    filter: { type: 'lowpass', freq: 3000, Q: 1.5 },
    envelope: { attack: 0.008, decay: 0.4, sustain: 0.0, release: 0.03 },
    unison: 1, reverbSend: 0.2,
    fm: { ratio: 2.0, index: 10 }, noise: null
  }),
  P({
    name: 'low-drone', bus: 'music',
    voices: [
      { type: 'sawtooth', detune: -5, gain: 0.25 },
      { type: 'sawtooth', detune: 0, gain: 0.25 },
      { type: 'sawtooth', detune: 5, gain: 0.25 }
    ],
    filter: { type: 'lowpass', freq: 400, Q: 2.0 },
    envelope: { attack: 1.0, decay: 0.3, sustain: 0.9, release: 1.0 },
    unison: 3, reverbSend: 0.4,
    fm: null, noise: null
  })
];

export function get(name) {
  return INSTRUMENTS.find((i) => i.name === name) || null;
}