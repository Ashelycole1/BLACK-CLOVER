// Phone-remote relay server (standalone project).
// Claude Code: implement per docs/REMOTE_PROTOCOL.md (Phase 5).
// Responsibilities: serve public/ over HTTPS (self-signed via `selfsigned`, no OpenSSL needed),
// WebSocket relay phone -> game, print QR code with LAN URL, forward rumble game -> phone.
console.log('remote: scaffold only. See docs/REMOTE_PROTOCOL.md');
