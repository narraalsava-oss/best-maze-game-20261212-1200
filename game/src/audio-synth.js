// audio-synth.js — every sound is synthesized; the game ships no audio files.
// Soft wooden steps, a brass key chime, the sluice clunk, portal shimmer,
// a warden's low warning drum, and a pentatonic gamelan-flavoured finish
// arpeggio. M toggles mute; nothing plays before the first input.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, { type = 'sine', gain = 0.12, delay = 0, slide = 0 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + seconds);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.07, { type: 'triangle', gain: 0.035 }); },
  bump() { tone(95, 0.1, { type: 'triangle', gain: 0.07, slide: -30 }); },
  gem() { tone(1180, 0.16, { gain: 0.07 }); tone(1760, 0.2, { gain: 0.05, delay: 0.05 }); },
  key() { tone(880, 0.14, { type: 'triangle', gain: 0.09 }); tone(1318, 0.22, { type: 'triangle', gain: 0.09, delay: 0.09 }); },
  door() { tone(140, 0.35, { type: 'sawtooth', gain: 0.05, slide: 90 }); tone(660, 0.25, { gain: 0.06, delay: 0.18 }); },
  lever() { tone(220, 0.12, { type: 'square', gain: 0.045 }); tone(150, 0.22, { type: 'triangle', gain: 0.09, delay: 0.1, slide: -50 }); },
  portal() { tone(520, 0.4, { gain: 0.08, slide: 760 }); },
  chalk() { tone(2400, 0.05, { type: 'triangle', gain: 0.03 }); },
  thread() { tone(740, 0.3, { gain: 0.06, slide: 240 }); },
  wardenNear() { tone(73, 0.28, { type: 'sine', gain: 0.14 }); },
  caught() { tone(196, 0.4, { type: 'sawtooth', gain: 0.08, slide: -120 }); },
  win() {
    [523, 587, 659, 784, 880, 1046].forEach((f, i) =>
      tone(f, 0.55, { type: 'triangle', gain: 0.09, delay: i * 0.11 }));
  },
  click() { tone(660, 0.06, { type: 'triangle', gain: 0.05 }); },
};
