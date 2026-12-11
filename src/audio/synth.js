// m-audio-synth — WebAudio engine: voices, filters, reverb bus. AUDIO.md §Engine Architecture, §Mixer.

export function createSynth(ctx) {
  const RATE = ctx.sampleRate || 44100;
  const DEFAULT_GAIN = { music: 0.6, sfx: 0.7, ui: 0.5, ambience: 0.4 };

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.25;
  limiter.connect(ctx.destination);

  const buses = {};
  for (const [name, gain] of Object.entries(DEFAULT_GAIN)) {
    const g = ctx.createGain();
    g.gain.value = gain;
    g.connect(limiter);
    buses[name] = g;
  }

  const revLen = Math.floor(4 * RATE);
  const revBuf = ctx.createBuffer(2, revLen, RATE);
  const revData = [];
  for (let c = 0; c < revBuf.numberOfChannels; c++) {
    const d = revBuf.getChannelData(c);
    for (let i = 0; i < revLen; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-3 * i / revLen);
    revData[c] = d;
  }
  revBuf.getChannelData = (c) => revData[c];
  const revGain = ctx.createGain();
  revGain.gain.value = 1;
  const reverb = ctx.createConvolver();
  reverb.buffer = revBuf;
  reverb.connect(revGain);
  revGain.connect(limiter);

  const notes = [];
  let ducked = false;
  let vol = 1.0;
  let rawVol = 0.8; // the raw master slider value, for replaying on track changes
  const level = { music: 1, sfx: 1, ui: 1, ambience: 1 }; // per-part multipliers from the Options screen

  function play(patch, freq, when = ctx.currentTime, dur) {
    const t = when;
    const env = patch.envelope;
    const bus = buses[patch.bus] || buses.music;

    const amp = ctx.createGain();
    amp.gain.value = 0;
    const send = ctx.createGain();
    send.gain.value = patch.reverbSend || 0;
    amp.connect(send);
    amp.connect(bus);
    send.connect(reverb);

    const filt = ctx.createBiquadFilter();
    filt.type = patch.filter.type;
    filt.frequency.value = patch.filter.freq;
    filt.Q.value = patch.filter.Q;
    filt.connect(amp);

    const liveNodes = [];
    const start = (node) => { node.start(t); liveNodes.push(node); };

    let lfoDepth = null;
    if (patch.vibrato) {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = patch.vibrato.rate;
      lfoDepth = ctx.createGain();
      lfoDepth.gain.value = patch.vibrato.depth;
      lfo.connect(lfoDepth);
      start(lfo);
    }

    let fmDepth = null;
    if (patch.fm) {
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.value = freq * patch.fm.ratio;
      fmDepth = ctx.createGain();
      fmDepth.gain.value = patch.fm.index * mod.frequency.value;
      mod.connect(fmDepth);
      start(mod);
    }

    for (const v of patch.voices) {
      if (v.type === 'noise') {
        const src = ctx.createBufferSource();
        const len = Math.floor(RATE);
        src.buffer = ctx.createBuffer(1, len, RATE);
        const d = src.buffer.getChannelData(0);
        const color = patch.noise ? patch.noise.type : 'white';
        if (color === 'pink') {
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.76161 * b5 - white * 0.0168980;
            d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
            b6 = white * 0.115926;
          }
        } else if (color === 'brown') {
          let lastOut = 0;
          for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + 0.02 * white) / 1.02;
            d[i] = lastOut * 3.5;
          }
        } else {
          for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        }
        src.connect(filt);
        start(src);
      } else {
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.value = freq;
        osc.detune.value = v.detune || 0;
        const vg = ctx.createGain();
        vg.gain.value = v.gain || 1;
        osc.connect(vg);
        vg.connect(filt);
        if (lfoDepth) lfoDepth.connect(osc.detune);
        if (fmDepth) fmDepth.connect(osc.frequency);
        start(osc);
      }
    }

    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.8, t + env.attack);
    amp.gain.linearRampToValueAtTime(0.8 * env.sustain, t + env.attack + env.decay);

    const note = { patch, amp, liveNodes, _scheduled: dur != null };
    notes.push(note);

    if (dur != null) {
      const relTime = Math.max(t + dur, ctx.currentTime);
      note.amp.gain.cancelScheduledValues(relTime);
      note.amp.gain.setValueAtTime(Math.max(note.amp.gain.value, 0.0001), relTime);
      note.amp.gain.exponentialRampToValueAtTime(0.0001, relTime + env.release);
      for (const n of note.liveNodes) { try { n.stop(relTime + env.release + 0.01); } catch {} }
    }

    note.release = (at) => {
      const rt = at != null ? at : ctx.currentTime;
      note.amp.gain.cancelScheduledValues(rt);
      note.amp.gain.setValueAtTime(Math.max(note.amp.gain.value, 0.0001), rt);
      note.amp.gain.exponentialRampToValueAtTime(0.0001, rt + env.release);
      for (const n of note.liveNodes) { try { n.stop(rt + env.release + 0.01); } catch {} }
      const idx = notes.indexOf(note);
      if (idx >= 0) notes.splice(idx, 1);
    };

    return note;
  }

  function release(patch) {
    const t = ctx.currentTime;
    const env = patch.envelope;
    for (let i = notes.length - 1; i >= 0; i--) {
      const note = notes[i];
      if (note.patch !== patch || note._scheduled) continue;
      notes.splice(i, 1);
      note.amp.gain.cancelScheduledValues(t);
      note.amp.gain.setValueAtTime(Math.max(note.amp.gain.value, 0.0001), t);
      note.amp.gain.exponentialRampToValueAtTime(0.0001, t + env.release);
      for (const n of note.liveNodes) { try { n.stop(t + env.release + 0.01); } catch {} }
    }
  }

  function setDucking(on) {
    ducked = on;
    const t = ctx.currentTime;
    buses.music.gain.cancelScheduledValues(t);
    buses.music.gain.setValueAtTime(buses.music.gain.value, t);
    buses.music.gain.linearRampToValueAtTime(on ? 0.25 * vol : DEFAULT_GAIN.music * level.music * vol, t + 0.5);
  }

  function setVolume(v) {
    rawVol = v;
    vol = v;
    for (const name of Object.keys(DEFAULT_GAIN))
      buses[name].gain.value = DEFAULT_GAIN[name] * level[name] * vol;
    if (ducked) buses.music.gain.value = 0.25 * vol;
  }

  function releaseAll() {
    const t = ctx.currentTime;
    const FADE = 0.05;
    for (const note of notes) {
      note.amp.gain.cancelScheduledValues(t);
      note.amp.gain.setValueAtTime(Math.max(note.amp.gain.value, 0.0001), t);
      note.amp.gain.exponentialRampToValueAtTime(0.0001, t + FADE);
      for (const n of note.liveNodes) { try { n.stop(t + FADE + 0.01); } catch {} }
    }
    notes.length = 0;
    buses.music.gain.cancelScheduledValues(t);
    buses.music.gain.setValueAtTime(buses.music.gain.value, t);
    buses.music.gain.linearRampToValueAtTime(0, t + FADE);
    revGain.gain.cancelScheduledValues(t);
    revGain.gain.setValueAtTime(revGain.gain.value, t);
    revGain.gain.linearRampToValueAtTime(0, t + FADE);
  }

  function restoreMusic() {
    const t = ctx.currentTime;
    buses.music.gain.cancelScheduledValues(t);
    buses.music.gain.setValueAtTime(buses.music.gain.value, t);
    buses.music.gain.linearRampToValueAtTime(DEFAULT_GAIN.music * level.music * vol, t + 0.3);
    revGain.gain.cancelScheduledValues(t);
    revGain.gain.setValueAtTime(revGain.gain.value, t);
    revGain.gain.linearRampToValueAtTime(1, t + 0.3);
  }

  // Options screen: { musicVolume, sfxVolume, uiVolume, ambienceVolume }, each 0.0-1.0.
  // These are already normalized to 1.0 at defaults by the caller.
  function setLevels(l) {
    const map = {
      music: l.musicVolume,
      sfx: l.sfxVolume,
      ui: l.uiVolume,
      ambience: l.ambienceVolume,
    };
    for (const name of Object.keys(map))
      if (typeof map[name] === 'number' && isFinite(map[name])) level[name] = map[name];
    setVolume(rawVol);
  }

  function dispose() {
    for (const note of notes)
      for (const n of note.liveNodes) { try { n.stop(); } catch {} }
    notes.length = 0;
    buses.music.gain.value = 0;
    for (const g of Object.values(buses)) g.disconnect();
    limiter.disconnect();
  }

  return { play, release, releaseAll, restoreMusic, setDucking, setVolume, setLevels, dispose, buses, limiter, reverb, revGain, ctx };
}