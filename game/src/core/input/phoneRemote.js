// Phone remote input source (docs/REMOTE_PROTOCOL.md). Silent unless connected; keyboard keeps working.
// Connects automatically when the game is served by the remote server (https on its port), or to ?remote=wss://ip:port/ws.
// Merges the latest `state` into ActionState; sends rumble on hits.

const BTN_MAP = { attack: 'attack', slash: 'antiMagicSlash', dodge: 'dodge', jump: 'jump', cast1: 'cast1', cast2: 'cast2',
  cast3: 'cast3', cast4: 'cast4', lockOn: 'lockOn', transform: 'transform', pause: 'pause', pageNext: 'pageNext', pagePrev: 'pagePrev' };
const GYRO_RATE = 0.0016; // radians per degree of tilt per tick

export class PhoneRemoteSource {
  device = 'phone';

  constructor(url) {
    this.url = url; this.ws = null; this.state = null; this.lastTs = 0; this.code = null; this.base = null; this.retry = 1000;
    if (url) this.connect();
  }

  static urlFromPage() {
    const q = new URLSearchParams(location.search).get('remote');
    if (q) return q;
    if (location.protocol === 'https:' && location.pathname.startsWith('/game')) return `wss://${location.host}/ws`;
    return null;
  }

  connect() {
    try { this.ws = new WebSocket(`${this.url}?role=host`); } catch { return; }
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'info') { this.code = m.code; this.onInfo?.(m.code); return; }
      if (m.t !== 'state' || m.ts < this.lastTs) return; // drop stale packets
      this.lastTs = m.ts; this.state = m;
    };
    this.ws.onclose = () => { this.state = null; setTimeout(() => this.connect(), this.retry); this.retry = Math.min(8000, this.retry * 2); };
    this.ws.onopen = () => { this.retry = 1000; };
  }

  rumble(ms = 60, strength = 0.6) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: 'rumble', ms, strength })); }

  poll(state) {
    const s = this.state;
    if (!s) return false;
    let used = false;
    for (const k in s.btn) if (s.btn[k] && BTN_MAP[k]) { state.setButton(BTN_MAP[k], true); used = true; }
    if (s.stick[0] || s.stick[1]) {
      state.addAxis('move', s.stick[0], s.stick[1]);
      if (Math.hypot(s.stick[0], s.stick[1]) > 0.95) state.setButton('sprint', true);
      used = true;
    }
    if (s.gyro && (s.gyro.b || s.gyro.g)) { // tilt relative to the pose when tilt was enabled
      if (!this.base) this.base = { b: s.gyro.b, g: s.gyro.g };
      const yaw = s.gyro.g - this.base.g, pitch = s.gyro.b - this.base.b;
      if (Math.abs(yaw) > 3 || Math.abs(pitch) > 3) { state.addAxis('look', yaw * GYRO_RATE, -pitch * GYRO_RATE); used = true; }
    } else this.base = null;
    return used;
  }
}
