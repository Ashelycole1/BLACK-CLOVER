# Phone remote

Turn your phone into the controller: virtual stick, attack, Anti Magic slash, skills 1-4, Black Asta, dodge, jump,
tilt-to-look, and rumble when you get hit (Android).

## Play
1. `npm run build` (the remote server hosts the built game)
2. `npm run remote` prints your Wi-Fi address, a pairing code and a QR code
3. On the PC open `https://<ip>:8443/game/` and accept the certificate warning once (it's a self-signed, LAN-only certificate)
4. On the phone (same Wi-Fi) scan the QR code, accept the warning, turn the phone sideways, and play

The game also connects from the dev server with `?remote=wss://<ip>:8443/ws`, after accepting the certificate at `https://<ip>:8443` once.

## Troubleshooting
- **Phone can't load the page:** both devices must be on the same Wi-Fi, and guest networks often block device-to-device traffic.
  Allow Node.js through Windows Firewall (Private networks).
- **Wrong address shown** (VirtualBox, VPN, Hyper-V adapters): set it yourself, e.g. `REMOTE_IP=192.168.1.11 npm run remote`.
- **"Wrong pairing code":** the code changes every time the server starts. Rescan the QR code.
- **iPhone tilt does nothing:** tap "Tilt to look" and allow motion access. iOS Safari has no vibration API, so no rumble there.

Protocol: `docs/REMOTE_PROTOCOL.md`. LAN only, so never expose port 8443 to the internet.
