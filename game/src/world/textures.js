// Hand-painted-looking textures generated on canvases at load (no image assets, nothing to license).
// Each returns a repeating THREE.CanvasTexture. Use with worldUV() so texel density is consistent.
import * as THREE from 'three';

const cache = new Map();
let seed = 1234;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function make(key, size, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  seed = [...key].reduce((a, ch) => a + ch.charCodeAt(0) * 131, 977);
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

function noise(g, s, count, colors, rMin, rMax, alpha = 0.25) {
  for (let i = 0; i < count; i++) {
    g.globalAlpha = alpha * (0.4 + rnd() * 0.6);
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const r = rMin + rnd() * (rMax - rMin);
    g.beginPath(); g.arc(rnd() * s, rnd() * s, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

export const TEX = {
  plaster: () => make('plaster', 256, (g, s) => {
    g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, s, s);
    noise(g, s, 400, ['#d8c8a6', '#f3e8d0', '#cdbb98'], 4, 18, 0.25);
    const grd = g.createLinearGradient(0, s * 0.75, 0, s); grd.addColorStop(0, 'rgba(90,70,40,0)'); grd.addColorStop(1, 'rgba(90,70,40,0.25)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  }),
  timber: () => make('timber', 128, (g, s) => {
    g.fillStyle = '#5b3a24'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 30; i++) { g.strokeStyle = rnd() < 0.5 ? '#4a2e1b' : '#6b4429'; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const y = rnd() * s; g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + rnd() * 6 - 3, s * 0.6, y + rnd() * 6 - 3, s, y); g.stroke(); }
  }),
  roofTiles: (base = '#a8452f') => make('roof' + base, 256, (g, s) => {
    const c = new THREE.Color(base);
    g.fillStyle = `#${c.clone().multiplyScalar(0.55).getHexString()}`; g.fillRect(0, 0, s, s);
    const rows = 8, cols = 8, th = s / rows, tw = s / cols;
    for (let r = 0; r < rows; r++) for (let k = -1; k < cols + 1; k++) {
      const x = k * tw + (r % 2 ? tw / 2 : 0), y = r * th;
      const shade = 0.8 + rnd() * 0.35;
      g.fillStyle = `#${c.clone().multiplyScalar(shade).getHexString()}`;
      g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + tw - 2, y); g.lineTo(x + tw - 2, y + th * 0.75);
      g.quadraticCurveTo(x + tw / 2, y + th * 1.05, x + 2, y + th * 0.75); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 4, y + 2, tw - 8, 3);
    }
  }),
  stone: () => make('stone', 256, (g, s) => {
    g.fillStyle = '#6f6a60'; g.fillRect(0, 0, s, s);
    const rows = 6, h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -h * 0.6 : 0;
      while (x < s) {
        const w = h * (1 + rnd() * 0.9), sh = 0.75 + rnd() * 0.4;
        g.fillStyle = `rgb(${158 * sh | 0},${150 * sh | 0},${136 * sh | 0})`;
        g.beginPath(); g.roundRect(x + 2, r * h + 2, w - 4, h - 4, 6); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x + 5, r * h + 4, w - 12, 3);
        x += w;
      }
    }
  }),
  planks: () => make('planks', 128, (g, s) => {
    const n = 5, w = s / n;
    for (let i = 0; i < n; i++) {
      const sh = 0.85 + rnd() * 0.3;
      g.fillStyle = `rgb(${128 * sh | 0},${86 * sh | 0},${52 * sh | 0})`; g.fillRect(i * w, 0, w, s);
      g.fillStyle = '#3a2416'; g.fillRect(i * w, 0, 2, s);
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(60,35,20,0.25)'; g.fillRect(i * w + 4 + rnd() * (w - 8), rnd() * s, 1.5, 10 + rnd() * 30); }
    }
  }),
  grass: () => make('grass', 256, (g, s) => {
    g.fillStyle = '#6f9a45'; g.fillRect(0, 0, s, s);
    noise(g, s, 500, ['#5f8a3a', '#82ad52', '#4f7a32', '#91b862'], 3, 14, 0.35);
    for (let i = 0; i < 900; i++) { g.strokeStyle = rnd() < 0.5 ? '#4e7a2e' : '#9cc66a'; g.globalAlpha = 0.5; g.lineWidth = 1; const x = rnd() * s, y = rnd() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 3 - 1.5, y - 3 - rnd() * 5); g.stroke(); }
    g.globalAlpha = 1;
  }),
  dirt: () => make('dirt', 256, (g, s) => {
    g.fillStyle = '#a58a62'; g.fillRect(0, 0, s, s);
    noise(g, s, 600, ['#8f7550', '#b89d73', '#7d6545'], 2, 10, 0.35);
  }),
  cobble: () => make('cobble', 256, (g, s) => {
    g.fillStyle = '#6b6152'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * s, y = rnd() * s, r = 9 + rnd() * 9, sh = 0.75 + rnd() * 0.4;
      for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) {
        g.fillStyle = `rgb(${165 * sh | 0},${155 * sh | 0},${138 * sh | 0})`;
        g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.8, rnd(), 0, Math.PI * 2); g.fill();
      }
    }
  }),
  bark: () => make('bark', 128, (g, s) => {
    g.fillStyle = '#5a3d27'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) { g.strokeStyle = rnd() < 0.5 ? '#3f2a1a' : '#6e4d33'; g.lineWidth = 2 + rnd() * 3; const x = rnd() * s; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + rnd() * 8 - 4, s); g.stroke(); }
  }),
  // alpha textures for instanced vegetation
  grassTuft: () => make('tuft', 128, (g, s) => {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) {
      const x = s * 0.15 + rnd() * s * 0.7, h = s * (0.45 + rnd() * 0.5), bend = (rnd() - 0.5) * 30;
      g.strokeStyle = ['#5e8f36', '#79a84a', '#93c05d', '#4c7a2a'][i % 4]; g.lineWidth = 3 + rnd() * 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, s); g.quadraticCurveTo(x + bend * 0.3, s - h * 0.5, x + bend, s - h); g.stroke();
    }
    if (rnd() < 2) for (let i = 0; i < 3; i++) { g.fillStyle = ['#f4e36b', '#f7f7f7', '#e98bb0'][i]; g.beginPath(); g.arc(s * (0.25 + i * 0.25), s * (0.35 + rnd() * 0.2), 5, 0, Math.PI * 2); g.fill(); }
  }),
  leafClump: () => make('leafclump', 256, (g, s) => { // greyscale-ish: vertex colours supply the hue
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 190; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * s * 0.4, sh = 175 + rnd() * 80 | 0;
      g.save(); g.translate(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); g.rotate(a + (rnd() - 0.5) * 1.6);
      g.fillStyle = `rgb(${sh},${sh},${sh * 0.9 | 0})`; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -10, 17, 0); g.quadraticCurveTo(0, 10, -15, 0); g.fill(); g.restore();
    }
  }),
  blades: () => make('blades', 128, (g, s) => {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 22; i++) {
      const x = s * (0.08 + rnd() * 0.84), h = s * (0.4 + rnd() * 0.55), bend = (rnd() - 0.5) * 34, w = 4 + rnd() * 3, sh = 170 + rnd() * 85 | 0;
      g.fillStyle = `rgb(${sh},${sh},${sh})`; g.beginPath(); g.moveTo(x - w, s); g.quadraticCurveTo(x - w * 0.4, s - h * 0.6, x + bend, s - h); g.quadraticCurveTo(x + w * 0.8, s - h * 0.5, x + w, s); g.fill();
    }
  }),
  blossoms: () => make('blossoms', 128, (g, s) => {
    g.clearRect(0, 0, s, s); g.lineWidth = 3; g.strokeStyle = '#5d8a45';
    for (let i = 0; i < 6; i++) { const x = s * (0.14 + i * 0.145), y = s * (0.2 + rnd() * 0.4); g.beginPath(); g.moveTo(x + 4, s); g.lineTo(x, y); g.stroke();
      g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 5, 0, 6.3); g.fill(); } g.fillStyle = '#f3c14b'; g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
  }),
  cloud: () => make('cloud', 256, (g, s) => {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) {
      const x = s * (0.2 + rnd() * 0.6), y = s * (0.45 + rnd() * 0.2), r = s * (0.1 + rnd() * 0.14);
      const grd = g.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
      grd.addColorStop(0, 'rgba(255,248,240,0.95)'); grd.addColorStop(0.7, 'rgba(255,255,255,0.85)'); grd.addColorStop(1, 'rgba(236,240,248,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }),
};

/**
 * Box-projected UVs in world units (call after transforms): faces facing X use (z, y), Y use (x, z), Z use (x, y).
 * metresPerRepeat controls texel density so every wall/roof matches regardless of size.
 */
export function worldUV(geo, metresPerRepeat = 2) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal, n = pos.count;
  const uv = new Float32Array(n * 2), k = 1 / metresPerRepeat;
  for (let i = 0; i < n; i++) {
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i)), az = Math.abs(nrm.getZ(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (ax >= ay && ax >= az) { uv[i * 2] = z * k; uv[i * 2 + 1] = y * k; } else if (ay >= az) { uv[i * 2] = x * k; uv[i * 2 + 1] = z * k; } else { uv[i * 2] = x * k; uv[i * 2 + 1] = y * k; }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
