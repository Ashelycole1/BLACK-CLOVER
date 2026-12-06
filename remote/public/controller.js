// Phone controller (docs/REMOTE_PROTOCOL.md): virtual stick + buttons + optional tilt-to-look.
// Sends `state` at 60 Hz while anything changes, 10 Hz heartbeat otherwise. Auto-reconnects with backoff.
const $ = (s) => document.querySelector(s);
const statusEl = $('.status');
const state = { t: 'state', ts: 0, stick: [0, 0], btn: {}, gyro: { a: 0, b: 0, g: 0 }, acc: { x: 0, y: 0, z: 0 } };
let ws = null, dirty = true, lastSend = 0, retry = 500, gyroOn = false, wakeLock = null;

const params = new URLSearchParams(location.search);
let code = params.get('code') || localStorage.getItem('remote.code') || '';
if (code) $('#code').value = code;

function setStatus(text, on) { statusEl.textContent = text; statusEl.dataset.state = on ? 'on' : 'off'; }

function connect() {
  if (!/^\d{4}$/.test(code)) { $('#pair').hidden = false; return; }
  $('#pair').hidden = true;
  ws = new WebSocket(`wss://${location.host}/ws?role=controller&code=${code}`);
  setStatus('Connecting…', false);
  ws.onopen = () => { retry = 500; ws.send(JSON.stringify({ t: 'hello', caps: { gyro: 'DeviceOrientationEvent' in window, vibrate: 'vibrate' in navigator } })); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome') setStatus(`Player ${m.slot}`, true);
    if (m.t === 'rumble' && navigator.vibrate) navigator.vibrate(Math.min(200, m.ms || 60));
  };
  ws.onclose = (e) => {
    setStatus(e.code === 4001 ? 'Wrong pairing code' : e.code === 4002 ? 'Game is full' : 'Reconnecting…', false);
    if (e.code === 4001) { localStorage.removeItem('remote.code'); $('#pair').hidden = false; return; }
    setTimeout(connect, retry); retry = Math.min(5000, retry * 2);
  };
}

$('#pair').addEventListener('submit', (e) => { e.preventDefault(); code = $('#code').value.trim(); localStorage.setItem('remote.code', code); connect(); });

// ---- stick: dynamic origin where the thumb lands, tracked by touch identifier ----
const zone = $('#stick'), base = $('.stick-base'), knob = $('.stick-knob');
let stickId = null, ox = 0, oy = 0;
const R = 70;
zone.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0]; if (stickId !== null) return;
  stickId = t.identifier; ox = t.clientX; oy = t.clientY;
  const r = zone.getBoundingClientRect();
  base.style.left = `${ox - r.left}px`; base.style.top = `${oy - r.top}px`;
}, { passive: true });
zone.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) if (t.identifier === stickId) {
    let dx = t.clientX - ox, dy = t.clientY - oy; const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.translate = `calc(-50% + ${dx}px) calc(-50% + ${dy}px)`;
    state.stick = [+(dx / R).toFixed(3), +(-dy / R).toFixed(3)]; dirty = true;
  }
}, { passive: true });
const endStick = (e) => { for (const t of e.changedTouches) if (t.identifier === stickId) { stickId = null; knob.style.translate = '-50% -50%'; state.stick = [0, 0]; dirty = true; } };
zone.addEventListener('touchend', endStick); zone.addEventListener('touchcancel', endStick);

// ---- buttons (multi-touch safe) ----
for (const b of document.querySelectorAll('[data-btn]')) {
  const name = b.dataset.btn; state.btn[name] = 0;
  const down = (e) => { e.preventDefault(); state.btn[name] = 1; b.classList.add('is-down'); dirty = true; navigator.vibrate?.(8); };
  const up = (e) => { e.preventDefault(); state.btn[name] = 0; b.classList.remove('is-down'); dirty = true; };
  b.addEventListener('touchstart', down); b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  b.addEventListener('mousedown', down); b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
}

// ---- tilt to look (optional; iOS needs a permission tap) ----
$('#gyro').addEventListener('click', async () => {
  if (!gyroOn && typeof DeviceOrientationEvent?.requestPermission === 'function') {
    try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return; } catch { return; }
  }
  gyroOn = !gyroOn;
  $('#gyro').setAttribute('aria-pressed', String(gyroOn)); $('#gyro').textContent = `Tilt to look: ${gyroOn ? 'on' : 'off'}`;
});
window.addEventListener('deviceorientation', (e) => {
  if (!gyroOn) return;
  state.gyro = { a: +(e.alpha || 0).toFixed(1), b: +(e.beta || 0).toFixed(1), g: +(e.gamma || 0).toFixed(1) }; dirty = true;
});
$('#hand').addEventListener('click', () => {
  const on = document.body.classList.toggle('left');
  $('#hand').setAttribute('aria-pressed', String(on));
});

// keep the screen on while playing
async function keepAwake() { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* unsupported */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
keepAwake();

// ---- send loop ----
(function tick(now) {
  if (ws?.readyState === 1 && (dirty || now - lastSend > 100)) {
    if (dirty || now - lastSend > 100) { state.ts = Date.now(); ws.send(JSON.stringify(state)); lastSend = now; dirty = false; }
  }
  requestAnimationFrame(tick);
})(0);
setInterval(() => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'ping', ts: Date.now() })); }, 2000);

connect();
