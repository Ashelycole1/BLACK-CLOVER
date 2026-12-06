# Remote project: phone as controller

Standalone project in `remote/`. Reuses the idea of OpenWii (phone page + relay + browser game)
but is its own codebase and speaks a small, documented protocol so any web game can use it.

## Run flow
1. `npm run remote` starts an HTTPS server (default port 8443) with a self-signed certificate.
2. Terminal prints the LAN URL + QR code. Phone and PC on the same Wi-Fi.
3. Phone opens `/controller.html`, accepts the certificate warning, taps **Enable motion sensors**
   (required on iOS for `DeviceMotionEvent.requestPermission()`).
4. Game page connects as a **host** to `wss://<lan-ip>:8443/ws?role=host`. Phone connects as
   `role=controller`. Server relays between them.

## Certificates (Windows-friendly)
Do NOT require OpenSSL. Generate the cert in Node with the `selfsigned` package on first run,
cache it in `remote/.certs/`. The cert must include the current LAN IP in `subjectAltName`.
Regenerate if the LAN IP changes.

Note: the game itself is served over HTTP in dev, so a browser page on `http://` cannot open a `wss://`
socket with an untrusted cert unless the user has first visited and accepted the cert on the PC.
Simplest path: serve the game from the remote server too (`/game` proxied or built `dist/`), or have
the game open the relay URL once to accept the cert. Claude Code: implement the "relay also serves
`game/dist`" option and document it.

## Messages (JSON over WebSocket)
Controller -> host (relayed, tagged with `slot`):
```json
{ "t": "hello", "slot": 1, "caps": { "gyro": true, "vibrate": true } }
{ "t": "state", "ts": 1234567, "stick": [0.0, 0.0],
  "btn": { "jump": 0, "dodge": 0, "attack": 0, "cast1": 0, "cast2": 0, "cast3": 0, "cast4": 0,
           "lockOn": 0, "slash": 0, "pageNext": 0, "pagePrev": 0, "pause": 0 },
  "gyro": { "a": 0.0, "b": 0.0, "g": 0.0 },
  "acc":  { "x": 0.0, "y": 0.0, "z": 0.0 } }
{ "t": "calibrate" }
{ "t": "ping", "ts": 1234567 }
```
Host -> controller:
```json
{ "t": "rumble", "ms": 80, "strength": 0.6 }
{ "t": "pong", "ts": 1234567 }
{ "t": "layout", "name": "combat" }
```
Rates: `state` at 60 Hz when anything changed, otherwise 10 Hz heartbeat. Drop stale packets
(older `ts`) on the host. Client-side smoothing for gyro only; buttons are never smoothed.

## Phone UI (`remote/public/`)
- Landscape lock prompt, large touch targets (>= 64 px), multi-touch safe (track by `touch.identifier`).
- Virtual stick on the left, radius 80 px, dynamic origin where the thumb lands.
- Right cluster: attack, dodge, jump, 4 spell buttons, bumpers. Haptic tick on press where supported.
- Settings drawer: gyro on/off, sensitivity, left-handed layout, calibrate.
- Wake lock (`navigator.wakeLock`) to keep the screen on.
- Connection status chip + auto-reconnect with backoff.

## Game side (`game/src/core/input/phoneRemote.js`)
Connects, merges `state` into `ActionState`, sends `rumble` on hit/cast events.
If the socket is not connected, source is silent and keyboard/mouse keeps working.

## Security
LAN only. Bind to the LAN interface, no auth beyond a 4-digit pairing code shown on the PC,
entered on the phone (reject extra controllers when the slot is full). Never expose to the internet.
