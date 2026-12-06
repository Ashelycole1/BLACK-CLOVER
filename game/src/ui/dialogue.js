// Text-box scenes (STORY_BIBLE: no voice, short lines). play(lines) resolves when the scene ends.
// Advance with attack / jump / Enter / click (via the action layer: call advance() from the game loop).

export class Dialogue {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'dialogue';
    this.el.hidden = true;
    this.speaker = document.createElement('div'); this.speaker.className = 'dialogue-speaker';
    this.text = document.createElement('div'); this.text.className = 'dialogue-text';
    this.hint = document.createElement('div'); this.hint.className = 'dialogue-hint';
    this.hint.textContent = 'Click / Space to continue';
    this.el.append(this.speaker, this.text, this.hint);
    document.body.appendChild(this.el);
    this.lines = null; this.i = 0; this.resolve = null; this.typed = 0; this.cooldown = 0;
  }

  get active() { return !!this.lines; }

  play(lines) {
    this.lines = lines; this.i = 0; this.el.hidden = false;
    this.show();
    return new Promise((r) => { this.resolve = r; });
  }

  show() {
    const l = this.lines[this.i];
    this.speaker.textContent = l.speaker;
    this.speaker.dataset.who = l.speaker.toLowerCase();
    this.full = l.text; this.typed = 0; this.text.textContent = '';
    this.cooldown = 0.15;
  }

  /** Called when the player presses an advance action. */
  advance() {
    if (!this.lines || this.cooldown > 0) return;
    if (this.typed < this.full.length) { this.typed = this.full.length; this.text.textContent = this.full; return; }
    this.i++;
    if (this.i >= this.lines.length) {
      this.lines = null; this.el.hidden = true;
      const r = this.resolve; this.resolve = null; r?.();
      return;
    }
    this.show();
  }

  update(dt) {
    if (!this.lines) return;
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.typed < this.full.length) {
      this.typed = Math.min(this.full.length, this.typed + dt * 55);
      this.text.textContent = this.full.slice(0, Math.floor(this.typed));
    }
  }
}
