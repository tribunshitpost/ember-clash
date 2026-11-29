// WAYANG DUEL — synthesized gamelan sound. No audio files, no network:
// every sound is built from WebAudio oscillators and filtered noise,
// the way a gamelan is built from bronze, bamboo and skin.

export class Gamelan {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.4;
    this.master.connect(this.context.destination);
  }

  tone(frequency, seconds, type, volume, when = 0) {
    if (!this.context || !this.enabled) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, filterFrequency, volume, when = 0) {
    if (!this.context || !this.enabled) return;
    const t0 = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  /** A kenong knock: the bright bronze ping of a landed hit. */
  hit() {
    this.tone(660, 0.12, 'triangle', 0.25);
    this.tone(990, 0.09, 'sine', 0.15);
  }

  /** A heavy blow: low drum plus bronze. */
  heavy() {
    this.noise(0.16, 500, 0.5);
    this.tone(180, 0.2, 'sine', 0.4);
    this.tone(540, 0.1, 'triangle', 0.2);
  }

  /** A blocked strike: a dry wooden clack. */
  block() {
    this.tone(320, 0.05, 'square', 0.14);
    this.noise(0.05, 2400, 0.2);
  }

  /** A perfect parry: a bright rising chime. */
  parry() {
    this.tone(523, 0.14, 'sine', 0.25);
    this.tone(784, 0.2, 'sine', 0.25, 0.05);
    this.tone(1046, 0.26, 'sine', 0.2, 0.1);
  }

  /** A kendang drum roll: the Kayon warning. */
  drumRoll() {
    this.noise(0.12, 700, 0.45);
    this.noise(0.12, 700, 0.4, 0.14);
    this.noise(0.18, 700, 0.5, 0.28);
  }

  /** A gong: the deep bronze voice of a round and of a knockout. */
  gong() {
    this.tone(98, 2.2, 'sine', 0.5);
    this.tone(147, 1.6, 'sine', 0.3);
    this.tone(196, 1.1, 'sine', 0.18);
    this.tone(294, 0.8, 'sine', 0.1);
  }

  /** A short UI tick for menus and selection. */
  tick() {
    this.tone(880, 0.05, 'sine', 0.18);
  }

  /** A jump whoosh: filtered noise rising. */
  jump() {
    this.noise(0.14, 1600, 0.16);
  }
}
