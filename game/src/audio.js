// audio.js — tiny WebAudio bleeps, no sound files at all.
// Every effect is one or two sine/triangle notes made in code.
// Audio starts only after the player's first gesture (browser rule),
// and the mute button silences everything.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create the AudioContext lazily, on the first user gesture. */
  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One note: frequency in Hz, length in seconds, kind of wave. */
  blip(freq, seconds = 0.08, kind = 'sine', volume = 0.12) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  /** Picking a letter: a short rising tick, higher as the word grows. */
  pick(step) {
    this.blip(420 + step * 45, 0.06, 'sine', 0.1);
  }

  /** A valid word: two bright notes, up. */
  good() {
    this.blip(523, 0.09, 'triangle', 0.14);
    setTimeout(() => this.blip(784, 0.12, 'triangle', 0.14), 70);
  }

  /** Not a word: one low buzz. */
  bad() {
    this.blip(140, 0.16, 'sawtooth', 0.08);
  }

  /** A tile turned to mould: a dull thud. */
  mould() {
    this.blip(90, 0.2, 'sine', 0.16);
  }

  /** Mould cleared: a soft chime. */
  clear() {
    this.blip(660, 0.08, 'sine', 0.12);
    setTimeout(() => this.blip(990, 0.1, 'sine', 0.12), 60);
  }

  /** Last ten seconds: a tick each second. */
  tick() {
    this.blip(880, 0.05, 'square', 0.05);
  }

  /** Round over: three notes down. */
  over() {
    this.blip(392, 0.12, 'triangle', 0.14);
    setTimeout(() => this.blip(330, 0.12, 'triangle', 0.14), 110);
    setTimeout(() => this.blip(262, 0.2, 'triangle', 0.14), 220);
  }
}
