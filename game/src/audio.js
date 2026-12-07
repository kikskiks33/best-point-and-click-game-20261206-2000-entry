// audio.js — small sounds, synthesized, no files.
//
// Everything is a few oscillators and a burst of filtered noise, made when
// needed and forgotten. There is no music track: the room is quiet except
// for what Lina does, which is how a lighthouse at dusk should sound.
// The M key (or the speaker corner) mutes it all.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, filterFreq, gain, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

// One name per moment in the game. main.js calls play(name) and forgets.
export function play(name) {
  switch (name) {
    case 'click':
      tone(660, 0.07, 'sine', 0.08);
      break;
    case 'take':
      tone(520, 0.09, 'triangle', 0.12);
      tone(780, 0.12, 'triangle', 0.1, 0.07);
      break;
    case 'pour':
      noise(0.5, 900, 0.06);
      tone(300, 0.4, 'sine', 0.05, 0.05);
      break;
    case 'fit':
      tone(440, 0.08, 'square', 0.05);
      tone(587, 0.1, 'square', 0.05, 0.08);
      break;
    case 'unlock':
      tone(392, 0.07, 'triangle', 0.1);
      tone(523, 0.09, 'triangle', 0.1, 0.09);
      break;
    case 'purr':
      tone(90, 0.5, 'sawtooth', 0.05);
      tone(135, 0.5, 'sawtooth', 0.04, 0.05);
      break;
    case 'light':
      noise(0.25, 2400, 0.12);
      tone(523, 0.3, 'sine', 0.1, 0.1);
      tone(659, 0.35, 'sine', 0.1, 0.22);
      tone(784, 0.5, 'sine', 0.1, 0.34);
      break;
    case 'step':
      noise(0.05, 400, 0.03);
      break;
    default:
      break;
  }
}
