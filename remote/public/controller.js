// Phone controller (docs/REMOTE_PROTOCOL.md): virtual stick + buttons + optional tilt-to-look.
// Sends `state` at up to 60 Hz while anything changes, 10 Hz heartbeat otherwise. Auto-reconnects with backoff.
// Pointer Events throughout (one code path for touch, pen and mouse; no duplicate mouse events on Android).
const $ = (s) => document.querySelector(s);
const statusEl = $('.status');
const state = { t: 'state', ts: 0, stick: [0, 0], btn: {}, gyro: { a: 0, b: 0, g: 0 }, acc: { x: 0, y: 0, z: 0 } };
let ws = null, dirty = true, lastSend = 0, retry = 500, wakeLock = null, slot = 0, rtt = 0;

// ---- preferences (persist per phone) ----
const prefs = Object.assign({ gyro: false, left: false, vib: true, big: false }, JSON.parse(localStorage.getItem('remote.prefs') || '{}'));
const savePrefs = () => localStorage.setItem('remote.prefs', JSON.stringify(prefs));
const canVibrate = 'vibrate' in navigator; // Android Chrome/Firefox; iOS Safari has no vibration API
const buzz = (ms) => { if (prefs.vib && canVibrate) navigator.vibrate(ms); };

const params = new URLSearchParams(location.search);
let code = params.get('code') || localStorage.getItem('remote.code') || '';
const codeIn = $('#code'), codeErr = $('#code-err');
if (code) codeIn.value = code;

function setStatus(text, s) { statusEl.textContent = text; statusEl.dataset.state = s; document.body.classList.toggle('offline', s !== 'on'); }
function showPair(err = '') {
  $('#pair').hidden = false; codeErr.textContent = err; codeIn.setAttribute('aria-invalid', String(!!err));
  setTimeout(() => codeIn.focus(), 50);
}

function connect() {
  if (!/^\d{4}$/.test(code)) { showPair(); return; }
  $('#pair').hidden = true;
  ws = new WebSocket(`wss://${location.host}/ws?role=controller&code=${code}`);
  setStatus('Connecting…', 'wait');
  ws.onopen = () => { retry = 500; ws.send(JSON.stringify({ t: 'hello', caps: { gyro: 'DeviceOrientationEvent' in window, vibrate: canVibrate } })); };
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'welcome') { slot = m.slot; setStatus(`Player ${slot}`, 'on'); buzz(30); }
    if (m.t === 'pong') { rtt = Date.now() - m.ts; setStatus(`Player ${slot}, ${rtt} ms`, 'on'); }
    if (m.t === 'rumble') buzz(Math.min(200, m.ms || 60));
  };
  ws.onclose = (e) => {
    releaseAll();
    if (e.code === 4001) { localStorage.removeItem('remote.code'); setStatus('Not connected', 'off'); showPair('That code did not match. Check the 4 digits on the game screen.'); return; }
    setStatus(e.code === 4002 ? 'Game is full, retrying…' : 'Connection lost, reconnecting…', 'wait');
    setTimeout(connect, retry); retry = Math.min(5000, retry * 2);
  };
}

$('#pair').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = codeIn.value.trim();
  if (!/^\d{4}$/.test(v)) { showPair('Enter exactly 4 digits.'); return; }
  code = v; localStorage.setItem('remote.code', code); codeErr.textContent = ''; codeIn.setAttribute('aria-invalid', 'false');
  connect();
});
codeIn.addEventListener('input', () => { codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 4); if (codeIn.value.length === 4) $('#pair').requestSubmit(); });

// ---- stick: origin where the thumb lands, radius from the drawn size (scales per phone), radial dead zone ----
const zone = $('#stick'), base = $('.stick-base'), knob = $('.stick-knob');
const DEAD = 0.12;
let stickId = null, ox = 0, oy = 0, R = 70;
zone.addEventListener('pointerdown', (e) => {
  if (stickId !== null) return;
  stickId = e.pointerId; zone.setPointerCapture(e.pointerId);
  const zr = zone.getBoundingClientRect(), half = base.offsetWidth / 2;
  // keep the whole base on screen even if the thumb lands at the edge
  const x = Math.min(zr.width - half, Math.max(half, e.clientX - zr.left)), y = Math.min(zr.height - half, Math.max(half, e.clientY - zr.top));
  ox = zr.left + x; oy = zr.top + y; R = half - knob.offsetWidth / 4;
  base.style.left = `${x}px`; base.style.top = `${y}px`;
  zone.classList.add('is-active'); document.body.classList.add('used');
  moveStick(e);
});
function moveStick(e) {
  let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
  if (d > R) { dx = dx / d * R; dy = dy / d * R; }
  knob.style.translate = `calc(-50% + ${dx}px) calc(-50% + ${dy}px)`;
  const m = Math.min(1, d / R), k = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD) / (m || 1); // rescale so output starts at 0 past the dead zone
  state.stick = [+(dx / R * k).toFixed(3), +(-dy / R * k).toFixed(3)]; dirty = true;
}
zone.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
function endStick(e) {
  if (e && e.pointerId !== stickId) return;
  stickId = null; knob.style.translate = '-50% -50%'; state.stick = [0, 0]; dirty = true;
  zone.classList.remove('is-active'); base.style.left = ''; base.style.top = '';
}
zone.addEventListener('pointerup', endStick); zone.addEventListener('pointercancel', endStick);

// ---- buttons: each finger is tracked, and sliding a thumb from one button to another works (like a real pad) ----
const pad = $('#buttons'), fingers = new Map(); // pointerId -> button element
for (const b of pad.querySelectorAll('[data-btn]')) state.btn[b.dataset.btn] = 0;
const btnAt = (x, y) => document.elementFromPoint(x, y)?.closest?.('[data-btn]') || null;
function refreshButtons() {
  const held = new Set(fingers.values());
  for (const b of pad.querySelectorAll('[data-btn]')) {
    const on = held.has(b) ? 1 : 0;
    if (state.btn[b.dataset.btn] !== on) { state.btn[b.dataset.btn] = on; dirty = true; b.classList.toggle('is-down', !!on); if (on) buzz(b.classList.contains('big') ? 12 : 8); }
  }
}
pad.addEventListener('pointerdown', (e) => { e.preventDefault(); fingers.set(e.pointerId, btnAt(e.clientX, e.clientY)); refreshButtons(); });
pad.addEventListener('pointermove', (e) => {
  if (!fingers.has(e.pointerId)) return;
  const b = btnAt(e.clientX, e.clientY);
  if (b !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, b); refreshButtons(); }
});
const lift = (e) => { if (fingers.delete(e.pointerId)) refreshButtons(); };
pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift); pad.addEventListener('lostpointercapture', lift);
pad.addEventListener('contextmenu', (e) => e.preventDefault()); // long-press menus on Android

// never leave a button stuck down: app switch, screen lock, notification shade, disconnect
function releaseAll() { fingers.clear(); refreshButtons(); if (stickId !== null) endStick(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); else keepAwake(); });
window.addEventListener('blur', releaseAll);

// ---- options sheet ----
const opts = $('#opts');
function setRow(id, on) { const r = $(id); r.setAttribute('aria-pressed', String(on)); r.querySelector('.val').textContent = on ? 'On' : 'Off'; }
function openOpts() { releaseAll(); opts.hidden = false; $('#opts-close').focus(); }
function closeOpts() { opts.hidden = true; $('#opts-open').focus(); }
$('#opts-open').addEventListener('click', openOpts);
$('#opts-close').addEventListener('click', closeOpts);
opts.addEventListener('click', (e) => { if (e.target === opts) closeOpts(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !opts.hidden) closeOpts(); });

function applyPrefs() {
  document.body.classList.toggle('left', prefs.left); document.body.classList.toggle('big', prefs.big);
  setRow('#hand', prefs.left); setRow('#size', prefs.big); setRow('#gyro', prefs.gyro); setRow('#vib', prefs.vib);
}
$('#hand').addEventListener('click', () => { prefs.left = !prefs.left; savePrefs(); applyPrefs(); });
$('#size').addEventListener('click', () => { prefs.big = !prefs.big; savePrefs(); applyPrefs(); });
if (canVibrate) { $('#vib').hidden = false; $('#vib').addEventListener('click', () => { prefs.vib = !prefs.vib; savePrefs(); applyPrefs(); buzz(40); }); }
$('#repair').addEventListener('click', () => { closeOpts(); ws?.close(); ws = null; code = ''; localStorage.removeItem('remote.code'); codeIn.value = ''; showPair(); });

// tilt to look (iOS asks permission on a tap; the preference is remembered but iOS needs the tap again each visit)
$('#gyro').addEventListener('click', async () => {
  if (!prefs.gyro && typeof DeviceOrientationEvent?.requestPermission === 'function') {
    try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return; } catch { return; }
  }
  prefs.gyro = !prefs.gyro; savePrefs(); applyPrefs();
});
window.addEventListener('deviceorientation', (e) => {
  if (!prefs.gyro) return;
  state.gyro = { a: +(e.alpha || 0).toFixed(1), b: +(e.beta || 0).toFixed(1), g: +(e.gamma || 0).toFixed(1) }; dirty = true;
});

// full screen hides the browser bars (Android, desktop); iPhone Safari has no element full screen, so the row stays hidden there
if (document.fullscreenEnabled) {
  const fs = $('#fs'); fs.hidden = false;
  fs.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}); }
    } catch { /* refused */ }
  });
  document.addEventListener('fullscreenchange', () => setRow('#fs', !!document.fullscreenElement));
}

// keep the screen on while playing
async function keepAwake() { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* unsupported */ } }
keepAwake();

// ---- send loop ----
(function tick(now) {
  if (ws?.readyState === 1 && (dirty || now - lastSend > 100)) { state.ts = Date.now(); ws.send(JSON.stringify(state)); lastSend = now; dirty = false; }
  requestAnimationFrame(tick);
})(0);
setInterval(() => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'ping', ts: Date.now() })); }, 2000);

applyPrefs();
connect();
