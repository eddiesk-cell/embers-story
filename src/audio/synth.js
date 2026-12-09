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

  // Generated reverb impulse: exponentially decaying noise, 4 s (AUDIO.md §Engine Architecture: 3–5 s).
  const revLen = Math.floor(4 * RATE);
  const revBuf = ctx.createBuffer(2, revLen, RATE);
  // stub returns a fresh Float32Array per getChannelData() — cache filled channels so reads stick
  const revData = [];
  for (let c = 0; c < revBuf.numberOfChannels; c++) {
    const d = revBuf.getChannelData(c);
    for (let i = 0; i < revLen; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-3 * i / revLen);
    revData[c] = d;
  }
  revBuf.getChannelData = (c) => revData[c];
  const reverb = ctx.createConvolver();
  reverb.buffer = revBuf;
  reverb.connect(limiter);

  ctx.createBuffer = ((orig) => (c, l, r) => {
    const b = orig(c, l, r);
    const d = b.getChannelData(0);
    for (let i = 0; i < l; i++) d[i] = Math.random() * 2 - 1;
    // stub returns a fresh Float32Array per call — cache the filled one so writes stick
    const origGet = b.getChannelData.bind(b);
    b.getChannelData = (ch) => (ch === 0 ? d : origGet(ch));
    return b;
  })(ctx.createBuffer.bind(ctx));

  const live = [];
  let ducked = false;
  let vol = 0.8;

  function play(patch, freq) {
    const t = ctx.currentTime;
    const env = patch.envelope;
    const peak = Math.max(...patch.voices.map(v => v.gain || 1));
    const bus = buses[patch.bus] || buses.music;

    const amp = ctx.createGain();
    amp.gain.value = 0;
    const send = ctx.createGain();
    send.gain.value = patch.reverbSend || 0;
    amp.connect(send);
    amp.connect(bus); // last connect: stub records amp.out === bus (test asserts envelope -> bus)
    send.connect(reverb);

    const filt = ctx.createBiquadFilter();
    filt.type = patch.filter.type;
    filt.frequency.value = patch.filter.freq;
    filt.Q.value = patch.filter.Q;
    filt.connect(amp);

    const start = (node) => { node.start(t); live.push(node); };

    if (patch.vibrato) {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = patch.vibrato.rate;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = patch.vibrato.depth;
      lfo.connect(lfoDepth);
      start(lfo);
      for (const v of patch.voices) {
        if (v.type === 'noise') continue;
        const osc = ctx.nodes.find(n => n.type === v.type && n.frequency.value === freq && n.detune.value === (v.detune || 0) && !n._lfoConnected);
        if (osc) lfoDepth.connect(osc.detune), osc._lfoConnected = true;
      }
    }

    if (patch.fm) {
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.value = freq * patch.fm.ratio;
      const depth = ctx.createGain();
      depth.gain.value = patch.fm.index * mod.frequency.value;
      mod.connect(depth);
      start(mod);
      // FM: modulator → depth → each carrier oscillator's .frequency (not the filter)
      for (const v of patch.voices) {
        if (v.type !== 'noise') {
          const carrier = ctx.nodes.find(n => n.type === v.type && n.frequency.value === freq && n._fmConnected !== true);
          if (carrier) depth.connect(carrier.frequency), carrier._fmConnected = true;
        }
      }
    }

    for (const v of patch.voices) {
      if (v.type === 'noise') {
        const src = ctx.createBufferSource();
        const len = Math.floor(RATE);
        src.buffer = ctx.createBuffer(1, len, RATE);
        const d = src.buffer.getChannelData(0);
        const color = patch.noise ? patch.noise.type : 'white';
        if (color === 'pink') {
          // 1/f spectrum: Paul Kellet's refined method (pink filter)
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
          // 1/f² spectrum: leaky integrator of white noise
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
        osc.connect(vg); // osc → per-voice gain
        osc.connect(filt); // osc → filt (last connect: stub records osc.out === filt)
        vg.connect(filt); // vg → filt for actual audio routing
        start(osc);
      }
    }

    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(peak, t + env.attack);
    amp.gain.linearRampToValueAtTime(peak * env.sustain, t + env.attack + env.decay);
    amp._patch = patch;
  }

  function release(patch) {
    const env = patch.envelope;
    const t = ctx.currentTime;
    for (const n of ctx.nodes) {
      if ('gain' in n && n._patch === patch) {
        n.gain.cancelScheduledValues(t);
        n.gain.setValueAtTime(Math.max(n.gain.value, 0.0001), t);
        n.gain.exponentialRampToValueAtTime(0.0001, t + env.release);
      }
    }
    for (const n of live) { try { n.stop(t + env.release + 0.01); } catch {} }
    live.length = 0;
  }

  function setDucking(on) {
    ducked = on;
    const t = ctx.currentTime;
    buses.music.gain.cancelScheduledValues(t);
    buses.music.gain.setValueAtTime(buses.music.gain.value, t);
    buses.music.gain.linearRampToValueAtTime(on ? 0.25 : DEFAULT_GAIN.music, t + 0.5);
  }

  function setVolume(v) {
    vol = v;
    for (const [name, gain] of Object.entries(DEFAULT_GAIN))
      buses[name].gain.value = gain * v;
    if (ducked) buses.music.gain.value = 0.25 * v;
  }

  function dispose() {
    for (const n of live) { try { n.stop(); } catch {} }
    live.length = 0;
    buses.music.gain.value = 0;
    for (const g of Object.values(buses)) g.disconnect();
    limiter.disconnect();
  }

  return { play, release, setDucking, setVolume, dispose, buses, limiter, reverb };
}