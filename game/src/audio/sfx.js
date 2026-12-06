// Synthesised SFX (WebAudio, no asset files = nothing to license). AUDIO_DIRECTION.md: master + sfx buses,
// max 16 voices, unlock on first gesture, mute when hidden, +-5% pitch variation.

const MAX_VOICES = 16;

export class Sfx {
  constructor() {
    this.ctx = null; this.voices = 0;
    this.volume = +(localStorage.getItem('clover.sfxVolume') ?? 0.7);
    const unlock = () => { this.init(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
    window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
    });
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.volume;
    this.comp = this.ctx.createDynamicsCompressor();
    this.master.connect(this.comp).connect(this.ctx.destination);
    const len = this.ctx.sampleRate; // 1 s of white noise, reused by every noisy sound
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  /** Audio track for the recorder (game SFX into the video). */
  streamTrack() {
    if (!this.ctx) return null;
    if (!this.dest) { this.dest = this.ctx.createMediaStreamDestination(); this.comp.connect(this.dest); }
    return this.dest.stream.getAudioTracks()[0] || null;
  }

  setVolume(master, sfx) {
    this.volume = master * sfx;
    if (this.master) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }

  _voice(dur) {
    if (!this.ctx || this.voices >= MAX_VOICES) return false;
    this.voices++; setTimeout(() => { this.voices--; }, dur * 1000 + 50);
    return true;
  }

  _env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  _noise(dur, type, f0, f1, peak, q = 1) {
    if (!this._voice(dur)) return;
    const c = this.ctx, t = c.currentTime, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise; src.playbackRate.value = 0.95 + Math.random() * 0.1;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    this._env(g, t, 0.01, peak, dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  _tone(dur, wave, f0, f1, peak) {
    if (!this._voice(dur)) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    const v = 0.95 + Math.random() * 0.1;
    o.type = wave; o.frequency.setValueAtTime(f0 * v, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * v), t + dur);
    this._env(g, t, 0.005, peak, dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  swing(heavy) { this._noise(heavy ? 0.28 : 0.18, 'bandpass', heavy ? 500 : 900, heavy ? 2200 : 3200, heavy ? 0.5 : 0.35, 1.2); }
  hit(heavy) { this._tone(heavy ? 0.22 : 0.14, 'sine', heavy ? 160 : 220, 50, 0.7); this._noise(0.06, 'highpass', 2000, 900, 0.3); }
  cut() { this._noise(0.35, 'highpass', 6000, 1500, 0.45, 2); this._tone(0.3, 'triangle', 1800, 600, 0.15); }
  dodge() { this._noise(0.2, 'bandpass', 400, 1400, 0.25); }
  jump() { this._tone(0.12, 'sine', 300, 520, 0.15); }
  land() { this._tone(0.1, 'sine', 120, 60, 0.3); }
  hurt() { this._tone(0.2, 'sawtooth', 220, 90, 0.25); }
  enemyCast() { this._tone(0.35, 'sine', 300, 900, 0.12); }
  enemyDie() { this._tone(0.45, 'triangle', 300, 60, 0.2); }
  refuse() { this._tone(0.12, 'square', 160, 140, 0.08); }
  gaugeFull() { this._tone(0.25, 'triangle', 880, 1320, 0.15); setTimeout(() => this._tone(0.3, 'triangle', 1320, 1760, 0.12), 90); }
  blackAsta() { this._tone(0.9, 'sawtooth', 70, 40, 0.5); this._noise(0.9, 'lowpass', 300, 80, 0.5); }
  slam() { this._tone(0.5, 'sine', 90, 30, 0.9); this._noise(0.4, 'lowpass', 1200, 100, 0.6); }
  chain() { for (let i = 0; i < 4; i++) setTimeout(() => this._noise(0.05, 'bandpass', 3500, 3000, 0.2, 8), i * 45); }
  shieldBreak() { this.cut(); this._tone(0.6, 'triangle', 1200, 200, 0.25); }
  wave() { this._tone(0.4, 'triangle', 440, 660, 0.15); }
  victory() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this._tone(0.4, 'triangle', f, f, 0.18), i * 120)); }
  ui() { this._tone(0.05, 'sine', 900, 900, 0.08); }
}
