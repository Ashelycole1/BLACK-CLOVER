// Plays the original score in data/music.js with instruments built from oscillators and noise (no audio files).
// Orchestra: string section, short strings, horn, brass swells, choir, war drums, sub bass, all in one generated hall reverb.
// Look-ahead scheduler (50 ms timer, 0.25 s ahead) keeps time steady on a slow CPU.
import { THEMES } from '../data/music.js';

const HZ = (n) => 440 * Math.pow(2, (n - 69) / 12);
const LEVEL = 0.5;

/** Instruments on any audio context, so the same score can also be rendered offline for tests. */
export class Orchestra {
  constructor(ctx, out) {
    this.ctx = ctx; this.dry = ctx.createGain(); this.dry.connect(out);
    this.wet = ctx.createGain(); const verb = ctx.createConvolver(), damp = ctx.createBiquadFilter(), ret = ctx.createGain();
    const n = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * Math.min(1, i / 500); }
    verb.buffer = ir; damp.type = 'lowpass'; damp.frequency.value = 3800; ret.gain.value = 0.55; this.wet.connect(verb).connect(damp).connect(ret).connect(out);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /** Detuned voices through a moving low-pass filter: the base of every sustained instrument. */
  voice(t, midi, dur, { type = 'sawtooth', peak, attack, release = 0.2, cut, cutTo = cut, q = 0.7, detune = [-7, 6], send = 0.5, pan = 0 }) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(), s = c.createGain(), end = t + dur + release;
    f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(cut, t); f.frequency.linearRampToValueAtTime(cutTo, t + Math.max(attack, dur * 0.7));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setValueAtTime(peak, t + Math.max(attack, dur)); g.gain.linearRampToValueAtTime(0, end);
    p.pan.value = pan; s.gain.value = send; f.connect(g).connect(p); p.connect(this.dry); p.connect(s).connect(this.wet);
    for (const d of detune) { const o = c.createOscillator(); o.type = type; o.frequency.value = HZ(midi); o.detune.value = d; o.connect(f); o.start(t); o.stop(end + 0.02); }
  }

  drum(t, kind, vel) {
    const c = this.ctx, g = c.createGain(), s = c.createGain(); s.gain.value = kind === 'tick' ? 0.12 : 0.45; g.connect(this.dry); g.connect(s).connect(this.wet);
    const [from, to, len, tone, hiss, cut] = { low: [118, 41, 0.55, 0.85, 0.3, 420], mid: [190, 82, 0.3, 0.5, 0.4, 1500], tick: [0, 0, 0.045, 0, 0.09, 6500] }[kind];
    if (tone) { const o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.11); a.gain.setValueAtTime(tone * vel, t); a.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(a).connect(g); o.start(t); o.stop(t + len); }
    const n = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), nl = kind === 'tick' ? len : len * 0.4; n.buffer = this.noise; f.type = kind === 'tick' ? 'highpass' : 'lowpass'; f.frequency.value = cut;
    a.gain.setValueAtTime(hiss * vel, t); a.gain.exponentialRampToValueAtTime(0.001, t + nl); n.connect(f).connect(a).connect(g); n.start(t, (t * 7.3) % 0.5); n.stop(t + nl);
  }

  /** Play everything that starts on step s (16ths, counted from the start of the theme). */
  step(T, s, t, d) {
    const len = T.chords.length * 16, on = T.form[Math.floor(s / len) % T.form.length], k = s % len, i = k % 16, bar = Math.floor(k / 16), chord = T.chords[bar], has = (l) => on.includes(l), swell = d * 16;
    if (i === 0) {
      if (has('sub')) this.voice(t, T.root + chord[0] - (chord[0] > 0 ? 12 : 0), swell * 0.92, { type: 'triangle', peak: 0.26, attack: 0.03, cut: 260, detune: [0], send: 0.05 });
      if (has('pad')) chord.forEach((n, v) => this.voice(t, T.root + 12 + n, swell, { peak: 0.05, attack: swell * 0.3, release: 0.7, cut: 500, cutTo: 1500, detune: [-9, 0, 8], send: 0.7, pan: (v - 1) * 0.5 }));
      if (has('choir')) for (const n of chord.slice(1)) this.voice(t, T.root + 24 + n, swell, { type: 'triangle', peak: 0.055, attack: swell * 0.25, release: 0.6, cut: 1100, q: 3, detune: [-12, 0, 11], send: 1 });
      if (has('brass') && bar % 2 === 0) for (const n of [chord[0], chord[1]]) this.voice(t, T.root + n, swell * 0.8, { peak: 0.13, attack: 0.07, release: 0.5, cut: 220, cutTo: 1700, q: 1.6, detune: [-11, 0, 12], send: 0.5 });
    }
    if (has('ost') && T.ostinato[i] != null) { const n = T.ostinato[i], note = n === 3 ? chord[0] + 12 : chord[n]; this.voice(t, T.root + 12 + note, d * 0.55, { peak: i % 4 === 0 ? 0.13 : 0.085, attack: 0.008, release: 0.09, cut: 2300, cutTo: 700, send: 0.35, pan: i % 2 ? 0.25 : -0.25 }); }
    if (has('tune')) for (const [at, n, l] of T.tune) if (at === k) this.voice(t, T.root + n, d * l * 0.92, { peak: 0.12, attack: Math.min(0.09, d * l * 0.3), release: 0.25, cut: 900, cutTo: 2200, q: 1.1, detune: [-6, 5], send: 0.7 });
    if (has('drums')) for (const kind of ['low', 'mid', 'tick']) if (T.drums[kind][i]) this.drum(t, kind, T.drums[kind][i]);
  }
}

export class Music {
  constructor(sfx) { this.sfx = sfx; this.theme = null; this.want = null; this.timer = null; this.volume = 0.6; this.master = null; }

  _ensure() {
    const ctx = this.sfx.ctx; if (!ctx) return null;
    if (!this.master) { this.master = ctx.createGain(); this.master.gain.value = this.volume * LEVEL; this.master.connect(this.sfx.comp); }
    return ctx;
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(v * LEVEL, this.sfx.ctx.currentTime, 0.1); }

  /** Cross-fade to a theme. Safe to call before the browser has unlocked audio. */
  play(name) {
    this.want = name;
    const ctx = this._ensure();
    if (!ctx) { this.waiting ??= setInterval(() => { if (this._ensure()) { clearInterval(this.waiting); this.waiting = null; this.play(this.want); } }, 300); return; }
    if (this.theme === name && this.timer) return;
    this._fade(1.2);
    this.theme = name; this.step = 0; this.next = ctx.currentTime + 0.12;
    this.bus = ctx.createGain(); this.bus.gain.value = THEMES[name]?.gain ?? 1; this.bus.connect(this.master); this.band = new Orchestra(ctx, this.bus);
    this.timer ??= setInterval(() => this._schedule(), 50);
  }

  stop() { clearInterval(this.timer); this.timer = null; this.theme = null; this._fade(0.6); }

  _fade(sec) { const b = this.bus; if (!b) return; this.bus = null; b.gain.setTargetAtTime(0, this.sfx.ctx.currentTime, sec / 4); setTimeout(() => b.disconnect(), sec * 1000 + 300); }

  _schedule() {
    const ctx = this.sfx.ctx, T = THEMES[this.theme]; if (!T || ctx.state !== 'running') return;
    const d = 60 / T.bpm / 4; if (this.next < ctx.currentTime - 0.5) this.next = ctx.currentTime + 0.05; // tab was asleep: carry on from now
    while (this.next < ctx.currentTime + 0.25) { this.band.step(T, this.step++, this.next, d); this.next += d; }
  }
}
