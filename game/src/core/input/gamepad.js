// Gamepad API source (standard mapping). Optional; does nothing without a pad.
import { radialDeadzone } from '../../util/math.js';
import { INPUT_TUNING } from '../../data/bindings.js';
import { FIXED_DT } from '../loop.js';
import { settings } from '../settings.js';

// standard mapping button indices
const MAP = {
  jump: [0], dodge: [1], attack: [2], cast1: [3], cast2: [5], cast3: [4], cast4: [7],
  antiMagicSlash: [6], transform: [8], sprint: [10], lockOn: [11], pause: [9], pageNext: [15], pagePrev: [14], interact: [13], map: [12],
};
const tmp = { x: 0, y: 0 };

export class GamepadSource {
  device = 'gamepad';

  poll(state) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let used = false;
    for (const pad of pads) {
      if (!pad || !pad.connected || pad.mapping !== 'standard') continue;
      for (const action in MAP) {
        const idx = MAP[action];
        for (let i = 0; i < idx.length; i++) {
          const b = pad.buttons[idx[i]];
          if (b && (b.pressed || b.value > 0.5)) { state.setButton(action, true); used = true; }
        }
      }
      const dz = INPUT_TUNING.stickDeadzone;
      radialDeadzone(pad.axes[0] || 0, pad.axes[1] || 0, dz, tmp);
      if (tmp.x || tmp.y) { state.addAxis('move', tmp.x, -tmp.y); used = true; }
      radialDeadzone(pad.axes[2] || 0, pad.axes[3] || 0, dz, tmp);
      if (tmp.x || tmp.y) {
        const r = INPUT_TUNING.gamepadLookRate * FIXED_DT * settings.get('mouseSensitivity');
        state.addAxis('look', tmp.x * r, tmp.y * r * (settings.get('invertY') ? -1 : 1));
        used = true;
      }
    }
    return used;
  }
}
