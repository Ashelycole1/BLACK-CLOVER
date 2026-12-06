// Merges all input sources into one ActionState, once per fixed tick.
// Usage: const input = new InputManager([kbm, pad]); input.update(); input.state.pressed('jump')
import { ActionState } from './actions.js';

export class InputManager {
  /** @param {{poll(state: ActionState): boolean, name?: string}[]} sources */
  constructor(sources = []) {
    this.state = new ActionState();
    this.sources = sources;
  }

  addSource(source) { this.sources.push(source); }

  update() {
    const s = this.state;
    s.beginTick();
    for (const src of this.sources) {
      if (src.poll(s) && src.device) s.lastDevice = src.device;
    }
    s.commit();
    return s;
  }
}
