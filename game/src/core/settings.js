// Player settings (ADR-009): versioned, persisted in localStorage, never crash on corrupt data.
// API: settings.get(key) | settings.set(key, value) | settings.onChange(fn)
// Systems subscribe and apply (engine quality, volumes, sensitivity, shake, difficulty...).

const KEY = 'clover.settings.v1';

export const DEFAULTS = Object.freeze({
  quality: 'auto', // low | medium | high | auto (auto = start low, adapt down if slow)
  masterVolume: 0.8,
  musicVolume: 0.6,
  sfxVolume: 0.8,
  mouseSensitivity: 1.0, // multiplier on data/bindings INPUT_TUNING
  invertY: false,
  screenShake: true,
  damageNumbers: true,
  difficulty: 'normal', // story | normal | challenge
  showFps: false,
});

export const DIFFICULTY = Object.freeze({
  story: { enemyDamage: 0.6, gaugeGain: 1.4 },
  normal: { enemyDamage: 1.0, gaugeGain: 1.0 },
  challenge: { enemyDamage: 1.4, gaugeGain: 0.8 },
});

class Settings {
  constructor() {
    this.values = { ...DEFAULTS };
    this.listeners = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && typeof saved === 'object') {
        for (const k of Object.keys(DEFAULTS)) if (typeof saved[k] === typeof DEFAULTS[k]) this.values[k] = saved[k];
      }
    } catch { /* corrupt: keep defaults */ }
  }

  get(k) { return this.values[k]; }

  set(k, v) {
    if (!(k in DEFAULTS) || this.values[k] === v) return;
    this.values[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(this.values)); } catch { /* storage full/private mode */ }
    for (const fn of this.listeners) fn(k, v);
  }

  /** Subscribe; fn(key, value). Called once per key immediately so systems start in sync. */
  onChange(fn) {
    this.listeners.add(fn);
    for (const k of Object.keys(this.values)) fn(k, this.values[k]);
    return () => this.listeners.delete(fn);
  }
}

export const settings = new Settings();
