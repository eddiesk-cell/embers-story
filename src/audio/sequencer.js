import { get } from './instruments.js';

const DUR = { s: 0.25, e: 0.5, q: 1, h: 2, w: 4, d: 1.5 };
const SEMI = { c:0,'c#':1,db:1,d:2,'d#':3,eb:3,e:4,f:5,'f#':6,gb:6,g:7,'g#':8,ab:8,a:9,'a#':10,bb:10,b:11 };
const FREQ = { C4:261.6, D4:293.66, E4:329.63, F4:349.23, G4:392.0, A4:440.0, B4:493.88, Bb4:466.16 };

export function noteToFreq(name) {
  if (name == null) return null;
  const m = /^([a-gA-G])([#b]?)(\d)$/.exec(name);
  if (!m) return null;
  const key = m[1].toUpperCase() + m[2] + m[3];
  if (FREQ[key]) return FREQ[key];
  const midi = 12 * ((+m[3]) + 1) + SEMI[m[1].toLowerCase() + (m[2] || '')];
  return +(440 * 2 ** ((midi - 69) / 12)).toFixed(2);
}

export function createSequencer(synth) {
  let timer = null;
  let events = [];
  const live = [];

  function stop() {
    if (timer !== null) { clearInterval(timer); timer = null; }
    events = [];
    synth.releaseAll?.();
    live.length = 0;
  }

  function play(track) {
    stop();
    if (synth.buses) {
      const g = synth.buses.music.gain;
      const now = synth.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(1, now + 0.3);
    }
    const beatSec = 60 / track.bpm;

    if (synth.buses) {
      const g = synth.buses.music.gain;
      const now = synth.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(1, now + 0.3);
    }

    if (track.pattern) {
      const patch = get(track.instrument);
      if (patch) {
        let t = 0;
        for (const note of track.pattern) {
          if (note.note) {
            const dur = DUR[note.dur] || 1;
            events.push({ patch, freq: noteToFreq(note.note), offset: t, dur: dur * beatSec });
            t += dur * beatSec;
          } else {
            t += (DUR[note.dur] || 1) * beatSec;
          }
        }
      }
    } else if (track.parts) {
      for (const part of track.parts) {
        const patch = get(part.instrument);
        if (!patch) continue;

        if (part.steps) {
          part.steps.forEach((bar, b) => {
            for (let i = 0; i < bar.length && i < 16; i++) {
              if (bar[i] === 'x') {
                events.push({ patch, freq: noteToFreq('C4'), offset: b * 4 * beatSec + i * beatSec / 4, dur: beatSec / 4 });
              }
            }
          });
        } else if (part.bars) {
          let barOffset = 0;
          for (const bar of part.bars) {
            let t = 0;
            for (const token of bar.split(',').map(s => s.trim()).filter(Boolean)) {
              const m = /^([rA-Ga-g](?:[#b])?(?:\d)?(?:\+[A-Ga-g](?:[#b])?(?:\d)?)*)\s+([sedqhw])$/i.exec(token);
              if (!m) continue;
              const dur = DUR[m[2].toLowerCase()] || 1;
              if (m[1].toLowerCase() === 'r') { t += dur * beatSec; continue; }
              for (const note of m[1].split('+')) {
                events.push({ patch, freq: noteToFreq(note), offset: barOffset + t, dur: dur * beatSec });
              }
              t += dur * beatSec;
            }
            barOffset += 4 * beatSec;
          }
        }
      }
    }

    events.sort((a, b) => a.offset - b.offset);

    const loopLen = track.parts 
      ? Math.max(...track.parts.map(p => (p.bars || p.steps).length)) * 4 * beatSec
      : (events.length ? Math.max(...events.map(e => e.offset + e.dur)) : 0);

    const LOOKAHEAD = 1.0;
    let scheduled = 0;
    const startTime = synth.ctx.currentTime;

    timer = setInterval(() => {
      const now = synth.ctx.currentTime;
      const horizon = now + LOOKAHEAD;

      while (scheduled < events.length && events[scheduled].offset + startTime <= horizon) {
        const e = events[scheduled];
        live.push(synth.play(e.patch, e.freq, e.offset + startTime, e.dur));
        scheduled++;
      }

      if (scheduled === events.length) {
        if (!track.loop) { clearInterval(timer); timer = null; return; }
        for (const e of events) e.offset += loopLen;
        scheduled = 0;
      }
    }, 25);
  }

  return { play, stop };
}