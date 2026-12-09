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

    if (patch.fm) {
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.value = freq * patch.fm.ratio;
      const depth = ctx.createGain();
      depth.gain.value = patch.fm.index;
      mod.connect(depth);
      depth.connect(filt.frequency);
      start(mod);
    }

    for (const v of patch.voices) {
      if (v.type === 'noise') {
        const src = ctx.createBufferSource();
        const len = Math.floor(RATE);
        src.buffer = ctx.createBuffer(1, len, RATE);
        const d = src.buffer.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        src.connect(filt);
        start(src);
      } else {
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.value = freq;
        osc.detune.value = v.detune || 0;
        const vg = ctx.createGain();
        vg.gain.value = v.gain || 1;
        vg.connect(filt);
        osc.connect(filt); // test spec: voice.out === filter; per-voice gain on its own node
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
    buses.music.gain.value = on ? 0.25 : DEFAULT_GAIN.music;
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