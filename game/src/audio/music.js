// Procedural soundtrack: original themes sequenced live in WebAudio (no files, nothing to license).
// Themes: menu (calm plucked melody + pad), battle (drums, bass, arpeggio), boss (heavier, minor, faster).
// Look-ahead scheduler (setInterval 50 ms, schedules 0.2 s ahead) so timing stays tight on a slow CPU.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI -> Hz

// Each theme: bpm, steps per bar (16ths), chord roots per bar, scale for melody, patterns (1 = hit)
const THEMES = {
  menu: {
    bpm: 84, root: 50, // D3
    chords: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], // Dm  C  Bb  A(ish): wistful, hopeful
    melody: [12, null, 15, null, 17, null, 15, 12, 10, null, 12, null, 7, null, null, null,
      12, null, 15, 17, 19, null, 17, 15, 14, null, 12, null, 10, null, null, null],
    drums: null, bass: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], lead: 'pluck', pad: true,
  },
  battle: {
    bpm: 148, root: 45, // A2
    chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]],
    melody: [12, 15, 19, 15, 12, 15, 19, 22, 10, 14, 17, 14, 10, 14, 17, 21,
      8, 12, 15, 12, 8, 12, 15, 20, 10, 14, 17, 22, 21, 17, 14, 10],
    drums: { kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1] },
    bass: [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0], lead: 'saw', pad: false,
  },
  boss: {
    bpm: 160, root: 40, // E2
    chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 1, 5]], // phrygian menace
    melody: [12, null, 13, 12, 15, null, 13, 12, 10, null, 12, 13, 15, 17, 18, null,
      19, null, 18, 15, 13, null, 12, 13, 15, null, 13, 12, 10, 12, 13, null],
    drums: { kick: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1], hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    bass: [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1], lead: 'square', pad: true,
  },
};

export class Music {
  constructor(sfx) {
    this.sfx = sfx; this.theme = null; this.want = null; this.step = 0; this.next = 0; this.timer = null;
    this.volume = 0.6; this.out = null;
  }

  _ensure() {
    const ctx = this.sfx.ctx;
    if (!ctx) return null;
    if (!this.out) {
      this.out = ctx.createGain(); this.out.gain.value = this.volume * 0.35;
      this.out.connect(this.sfx.comp);
    }
    return ctx;
  }

  setVolume(v) { this.volume = v; if (this.out) this.out.gain.setTargetAtTime(v * 0.35, this.sfx.ctx.currentTime, 0.1); }

  /** Switch theme (crossfade by restarting on the next bar). Safe to call before audio is unlocked. */
  play(name) {
    this.want = name;
    if (!this._ensure()) { // wait for the first user gesture (Sfx unlocks the context)
      if (!this.waiting) { this.waiting = setInterval(() => { if (this._ensure()) { clearInterval(this.waiting); this.waiting = null; this.play(this.want); } }, 300); }
      return;
    }
    if (this.theme === name && this.timer) return;
    this.theme = name; this.step = 0; this.next = this.sfx.ctx.currentTime + 0.1;
    if (!this.timer) this.timer = setInterval(() => this._schedule(), 50);
  }

  stop() { clearInterval(this.timer); this.timer = null; this.theme = null; }

  _schedule() {
    const ctx = this.sfx.ctx, T = THEMES[this.theme];
    if (!ctx || !T || ctx.state !== 'running') return;
    const sixteenth = 60 / T.bpm / 4;
    while (this.next < ctx.currentTime + 0.2) {
      this._step(T, this.step, this.next, sixteenth);
      this.step = (this.step + 1) % (16 * T.chords.length);
      this.next += sixteenth;
    }
  }

  _step(T, s, t, dur) {
    const bar = Math.floor(s / 16) % T.chords.length, i = s % 16, chord = T.chords[bar];
    const root = T.root + chord[0];
    if (T.drums) {
      if (T.drums.kick[i]) this._kick(t);
      if (T.drums.snare[i]) this._noise(t, 0.12, 1800, 0.35);
      if (T.drums.hat[i]) this._noise(t, 0.03, 8000, 0.08);
    }
    if (T.bass[i]) this._tone(t, NOTE(root - 12 + (i % 8 === 6 ? 7 : 0)), dur * 1.8, 'triangle', 0.32);
    if (T.pad && i === 0) for (const n of chord) this._tone(t, NOTE(T.root + 12 + n), dur * 16, 'sine', 0.07, 0.3);
    const m = T.melody[(s % T.melody.length)];
    if (m !== null && m !== undefined && (T.lead !== 'pluck' || i % 2 === 0)) {
      this._tone(t, NOTE(T.root + m), dur * (T.lead === 'pluck' ? 3 : 0.9), T.lead === 'pluck' ? 'triangle' : T.lead === 'saw' ? 'sawtooth' : 'square', T.lead === 'pluck' ? 0.16 : 0.06);
    }
  }

  _tone(t, f, dur, type, peak, attack = 0.005) {
    const c = this.sfx.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  }

  _kick(t) {
    const c = this.sfx.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.2);
  }

  _noise(t, dur, freq, peak) {
    const c = this.sfx.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.sfx.noise; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.out); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }
}
