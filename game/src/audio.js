// EMBER CLASH — audio.js
// One clear job: every sound the game makes, synthesized with WebAudio. No audio
// files, no network: oscillators and filtered noise only. Created lazily on the
// first user gesture, so browsers never block it.

let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function isSoundEnabled() {
  return enabled;
}

function audio() {
  if (!enabled) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// A short pitched blip: the body of most effects.
function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// A burst of filtered noise: the impact of a hit, a block, a landing.
function noise(dur, vol, filterFreq) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  uiMove() { tone(520, 0.05, 'square', 0.05); },
  uiConfirm() { tone(660, 0.07, 'square', 0.07); tone(990, 0.09, 'square', 0.06); },
  jump() { tone(280, 0.12, 'sine', 0.08, 560); },
  swing() { noise(0.09, 0.10, 2400); },
  hitLight() { noise(0.08, 0.22, 1800); tone(180, 0.08, 'square', 0.12, 90); },
  hitHeavy() { noise(0.16, 0.32, 1200); tone(120, 0.16, 'square', 0.20, 55); },
  block() { tone(320, 0.06, 'square', 0.10); noise(0.05, 0.12, 3200); },
  special() { tone(240, 0.28, 'sawtooth', 0.12, 980); noise(0.2, 0.10, 4000); },
  ko() { tone(90, 0.7, 'sawtooth', 0.25, 38); noise(0.5, 0.30, 700); },
  round() { tone(440, 0.12, 'square', 0.10); tone(660, 0.18, 'square', 0.10); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.12), i * 110)); },
};
