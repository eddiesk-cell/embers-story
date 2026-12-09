// m-audio-sequencer — Step sequencer driving instruments on a clock. AUDIO.md §Tracks, §Instruments, §Mixer.

const SEMI = { c:0,'c#':1,db:1,d:2,'d#':3,eb:3,e:4,f:5,'f#':6,gb:6,g:7,'g#':8,ab:8,a:9,'a#':10,bb:10,b:11 };

export function noteToFreq(name) {
  if (name == null) return null;
  const m = /^([a-gA-G])([#b]?)(\d)$/.exec(name);
  if (!m) return null;
  const midi = 12 * ((+m[3]) + 1) + SEMI[m[1].toLowerCase() + (m[2] || '')];
  return +(440 * 2 ** ((midi - 69) / 12)).toFixed(1);
}

export function createSequencer(synth) {
  let timer = null;
  let running = false;
  let depth = 0;

  function stop() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
    running = false;
    depth = 0;
  }

  function play({ bpm, instrument, loop = true, pattern = [] }) {
    stop();
    if (pattern.length === 0) return;
    running = true;

    const stepMs = 60000 / bpm / 4;
    let idx = 0;

    const tick = () => {
      if (!running) return;
      const step = pattern[idx];
      if (step && step.note != null) synth.play(instrument, noteToFreq(step.note));
      idx++;
      if (idx >= pattern.length) {
        if (loop) idx = 0;
        else { stop(); return; }
      }
      depth++;
      if (depth > 3) return;
      timer = setTimeout(tick, stepMs);
    };

    timer = setTimeout(tick, 0);
  }

  return { play, stop };
}