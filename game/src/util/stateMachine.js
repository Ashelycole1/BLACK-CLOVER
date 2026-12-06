// Minimal finite state machine. States: { enter?(prev), update?(dt) -> nextName|undefined, exit?(next) }.
// `time` = seconds spent in the current state. Used by player and (Phase 4) enemies.

export class StateMachine {
  constructor(owner, states, initial, onChange) {
    this.owner = owner;
    this.states = states;
    this.onChange = onChange;
    this.name = initial;
    this.time = 0;
    states[initial].enter?.call(owner, null);
  }

  is(name) { return this.name === name; }

  set(next) {
    if (!this.states[next] || next === this.name) return;
    const prev = this.name;
    this.states[prev].exit?.call(this.owner, next);
    this.name = next;
    this.time = 0;
    this.states[next].enter?.call(this.owner, prev);
    this.onChange?.(next, prev);
  }

  /** Re-enter the current state (e.g. the next hit of a combo). */
  restart(name = this.name) {
    const prev = this.name;
    this.states[prev].exit?.call(this.owner, name);
    this.name = name; this.time = 0;
    this.states[name].enter?.call(this.owner, prev);
  }

  update(dt) {
    this.time += dt;
    const next = this.states[this.name].update?.call(this.owner, dt);
    if (next) this.set(next);
  }
}
