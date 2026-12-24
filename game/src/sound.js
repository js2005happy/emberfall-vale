// Synthesized sound: no audio files, everything is oscillators and noise.
export class ValeSound {
  constructor() { this.ctx = null; this.muted = false; this.musicTimer = 0; this.step = 0; }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination); }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur = 0.18, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  pickup() { this.tone(880, 0.12, 'sine', 0.14); setTimeout(() => this.tone(1318, 0.16, 'sine', 0.12), 70); }
  coin() { this.tone(1568, 0.09, 'square', 0.05); setTimeout(() => this.tone(2093, 0.14, 'square', 0.045), 60); }
  quest() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.15), i * 110)); }
  beacon() { this.tone(392, 0.7, 'triangle', 0.18, 392); }
  cart() { this.tone(98, 0.25, 'sawtooth', 0.05, -20); }
  splash() { this.tone(300, 0.25, 'sine', 0.1, -180); }
  win() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => this.tone(f, 0.45, 'triangle', 0.16), i * 140)); }
  update(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      this.musicTimer = 0.62;
      const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
      const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 2, 1];
      this.tone(scale[pattern[this.step % pattern.length]], 0.55, 'triangle', 0.045);
      if (this.step % 8 === 0) this.tone(130.8, 1.6, 'sine', 0.05);
      this.step++;
    }
  }
}
