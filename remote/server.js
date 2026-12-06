// Phone-remote relay (docs/REMOTE_PROTOCOL.md). Standalone: any web game can use it.
// - HTTPS with a self-signed cert generated in Node (`selfsigned`, no OpenSSL), cached in .certs/, LAN IP in SAN
// - serves public/ (phone controller) and ../game/dist at /game/ (so the game and wss:// share one trusted origin)
// - WebSocket relay at /ws: one host (the game), up to 2 controllers (phones) that must send the 4-digit pairing code
// LAN only: binds to the LAN interface. Never expose to the internet.
import https from 'node:https';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import selfsigned from 'selfsigned';
import { WebSocketServer } from 'ws';
import qrcode from 'qrcode-terminal';
import { execSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 8443);
const MAX_CONTROLLERS = 2;

/** Pick the Wi-Fi/Ethernet address phones can reach; skip virtual adapters (VirtualBox, Hyper-V, VMware, WSL, VPNs). */
function lanIp() {
  if (process.env.REMOTE_IP) return process.env.REMOTE_IP;
  const VIRTUAL = /virtualbox|vbox|vmware|vethernet|hyper-v|wsl|docker|loopback|tailscale|zerotier|hamachi|vpn/i;
  let best = null, bestScore = -1;
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
      let score = 1;
      if (/wi-?fi|wlan|wireless/i.test(name)) score += 4; else if (/ethernet|^en|^eth/i.test(name)) score += 2;
      if (VIRTUAL.test(name) || a.address.startsWith('192.168.56.')) score -= 5; // VirtualBox host-only default range
      if (score > bestScore) { bestScore = score; best = a.address; }
    }
  }
  return best || '127.0.0.1';
}

function certFor(ip) {
  const dir = path.join(here, '.certs'), file = path.join(dir, 'cert.json');
  try {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (c.ip === ip) return c;
  } catch { /* none yet */ }
  const pems = selfsigned.generate([{ name: 'commonName', value: 'clover-remote.local' }], {
    days: 365, keySize: 2048, algorithm: 'sha256',
    extensions: [{ name: 'subjectAltName', altNames: [{ type: 7, ip }, { type: 7, ip: '127.0.0.1' }, { type: 2, value: 'localhost' }] }],
  });
  const c = { ip, key: pems.private, cert: pems.cert };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(c));
  return c;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.vrm': 'application/octet-stream', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };

function serveStatic(root, rel, res) {
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; } // path traversal guard
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const ip = lanIp();
const code = String(Math.floor(1000 + Math.random() * 9000));
const { key, cert } = certFor(ip);
const publicDir = path.join(here, 'public'), gameDir = path.resolve(here, '..', 'game', 'dist');
if (!fs.existsSync(path.join(gameDir, 'index.html'))) { // first run: build the game so /game/ works
  console.log('[remote] No game build found, building it now (one time)...');
  try { execSync('npm run build', { cwd: path.resolve(here, '..'), stdio: 'inherit' }); } catch { console.log('[remote] Build failed: run "npm run build" in the project folder.'); }
}

const server = https.createServer({ key, cert }, (req, res) => {
  const url = new URL(req.url, `https://${req.headers.host}`);
  let p = decodeURIComponent(url.pathname);
  if (p === '/' ) { res.writeHead(302, { Location: '/controller.html' }); res.end(); return; }
  if (p === '/game') { res.writeHead(302, { Location: '/game/' }); res.end(); return; }
  if (p.startsWith('/game/')) {
    if (!fs.existsSync(gameDir)) { res.writeHead(503); res.end('Run "npm run build" first, then restart the remote.'); return; }
    p = p.slice(6) || 'index.html';
    if (p.endsWith('/')) p += 'index.html';
    serveStatic(gameDir, p, res); return;
  }
  serveStatic(publicDir, p, res);
});

// ---- relay ----
const wss = new WebSocketServer({ server, path: '/ws' });
let host = null;
const controllers = new Map(); // slot -> ws

wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'https://x').searchParams;
  const role = q.get('role');
  if (role === 'host') {
    if (host) host.close(4000, 'replaced by a new host');
    host = ws;
    ws.send(JSON.stringify({ t: 'info', code, controllers: controllers.size }));
    ws.on('message', (data) => { // host -> all controllers (rumble, layout, pong)
      for (const c of controllers.values()) if (c.readyState === 1) c.send(data.toString());
    });
    ws.on('close', () => { if (host === ws) host = null; });
    console.log('[remote] game connected');
    return;
  }
  if (role === 'controller') {
    if (q.get('code') !== code) { ws.close(4001, 'wrong pairing code'); return; }
    let slot = 0;
    for (let s = 1; s <= MAX_CONTROLLERS; s++) if (!controllers.has(s)) { slot = s; break; }
    if (!slot) { ws.close(4002, 'all controller slots are taken'); return; }
    controllers.set(slot, ws);
    ws.send(JSON.stringify({ t: 'welcome', slot }));
    console.log(`[remote] phone joined as player ${slot}`);
    ws.on('message', (data) => {
      let msg; try { msg = JSON.parse(data.toString()); } catch { return; }
      if (msg.t === 'ping') { ws.send(JSON.stringify({ t: 'pong', ts: msg.ts })); return; }
      msg.slot = slot;
      if (host && host.readyState === 1) host.send(JSON.stringify(msg));
    });
    ws.on('close', () => { controllers.delete(slot); console.log(`[remote] player ${slot} left`); });
    return;
  }
  ws.close(4003, 'unknown role');
});

server.listen(PORT, '0.0.0.0', () => { // all interfaces: localhost on this PC + the Wi-Fi address for phones
  const ctrl = `https://${ip}:${PORT}/controller.html?code=${code}`;
  console.log('\nClover Arena phone remote');
  console.log(`  1. On this PC open the game:   https://localhost:${PORT}/game/`);
  console.log('     The browser warns "Your connection is not private": that is expected for this LAN-only certificate.');
  console.log('     Click Advanced > Proceed to localhost (unsafe). Windows may also ask to allow Node.js on private networks: allow it.');
  console.log(`  2. On your phone (same Wi-Fi):  ${ctrl}`);
  console.log(`     Pairing code: ${code}\n`);
  qrcode.generate(ctrl, { small: true });
});
