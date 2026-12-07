// Anime-style faces painted at runtime on a canvas (no image assets). Mapped onto a curved patch in front
// of the head. Canvas left = the character's right side (we look at the face). Our own drawing style.
import * as THREE from 'three';

const S = 256;
const cache = new Map();

/**
 * face = { eyes: hex, eyeSize: 0.8..1.3, eyeShape: 'round'|'sharp'|'narrow', brow: angle, browColor, mouth: 'grin'|'flat'|'smirk'|'open',
 *          lashes: bool (feminine lashes), stubble, scar, tired (dark bags) }
 */
export function faceTexture(face, key, closed = false) {
  if (closed) key = key && `${key}:closed`;
  if (key && cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const eye = new THREE.Color(face.eyes);
  const dark = `#${eye.clone().multiplyScalar(0.45).getHexString()}`, light = `#${eye.clone().lerp(new THREE.Color(0xffffff), 0.35).getHexString()}`;
  const mid = `#${eye.getHexString()}`;
  const size = face.eyeSize ?? 1, sharp = face.eyeShape === 'sharp', narrow = face.eyeShape === 'narrow';
  const ew = 30 * size, eh = (sharp ? 20 : narrow ? 13 : 27) * size, ey = 136;

  for (const side of [-1, 1]) {
    const ex = S / 2 + side * 44;
    if (closed) { // blink frame: a soft curved lash line where the eye was
      g.save(); g.translate(ex, ey + eh * 0.25);
      g.beginPath(); g.ellipse(0, 0, ew * 0.95, eh * 0.35, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      g.lineWidth = face.lashes ? 5 : 4; g.lineCap = 'round'; g.strokeStyle = '#1a1214'; g.stroke(); g.restore();
    }
    if (!closed) {
    g.save(); g.translate(ex, ey);
    if (sharp) g.rotate(side * 0.12);
    // sclera (almond)
    g.beginPath(); g.ellipse(0, 0, ew, eh, 0, 0, Math.PI * 2); g.fillStyle = '#fbf8f2'; g.fill();
    g.save(); g.clip();
    // iris with vertical gradient (dark top -> light bottom, classic anime)
    const ir = eh * (narrow ? 1.3 : 0.95), iw = Math.min(ew * 0.62, ir * 0.85);
    const grad = g.createLinearGradient(0, -ir, 0, ir);
    grad.addColorStop(0, dark); grad.addColorStop(0.5, mid); grad.addColorStop(1, light);
    g.beginPath(); g.ellipse(side * -2, 2, iw, ir, 0, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = dark; g.stroke();
    g.beginPath(); g.ellipse(side * -2, 3, iw * 0.42, ir * 0.5, 0, 0, Math.PI * 2); g.fillStyle = '#111'; g.fill();
    // highlights
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.ellipse(side * -2 - iw * 0.35, -ir * 0.35, iw * 0.3, ir * 0.22, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(side * -2 + iw * 0.3, ir * 0.4, iw * 0.12, 0, Math.PI * 2); g.fill();
    // upper-lid shadow
    g.fillStyle = 'rgba(40,20,20,0.25)'; g.fillRect(-ew, -eh, ew * 2, eh * 0.45);
    g.restore();
    // upper lash line (thick, winged at the outer corner)
    g.beginPath();
    g.ellipse(0, 0, ew * 1.04, eh * 1.06, 0, Math.PI * 1.02, Math.PI * 1.98);
    g.lineWidth = face.lashes ? 6 : 5; g.lineCap = 'round'; g.strokeStyle = '#1a1214'; g.stroke();
    // outer wing
    g.beginPath(); g.moveTo(side * ew * 0.95, -eh * 0.35); g.lineTo(side * (ew + (face.lashes ? 12 : 6)), -eh * (face.lashes ? 0.9 : 0.6));
    g.lineWidth = face.lashes ? 4 : 3; g.stroke();
    if (face.lashes) for (let k = 0; k < 2; k++) {
      g.beginPath(); g.moveTo(side * ew * (0.55 + k * 0.25), -eh * 0.95); g.lineTo(side * ew * (0.7 + k * 0.3), -eh * 1.35); g.lineWidth = 2.5; g.stroke();
    }
    // lower lash (thin, partial)
    g.beginPath(); g.ellipse(0, 0, ew * 0.95, eh * 1.0, 0, Math.PI * 0.15, Math.PI * 0.6); g.lineWidth = 1.6; g.strokeStyle = 'rgba(26,18,20,0.7)'; g.stroke();
    if (face.tired) { g.beginPath(); g.ellipse(0, eh * 1.25, ew * 0.7, 3, 0, 0, Math.PI); g.strokeStyle = 'rgba(80,50,70,0.5)'; g.lineWidth = 2; g.stroke(); }
    g.restore();
    } // end open eyes

    // brow
    const ba = (face.brow ?? 0.2) * side;
    g.save(); g.translate(ex + side * 2, ey - eh - 16 * size); g.rotate(ba);
    g.beginPath(); g.moveTo(-26, 2); g.quadraticCurveTo(0, -6, 26, 0); g.lineTo(26, 6); g.quadraticCurveTo(0, 0, -26, 8); g.closePath();
    g.fillStyle = face.browColor || '#222'; g.fill();
    g.restore();
  }

  // nose: a tiny shadow tick
  g.strokeStyle = 'rgba(150,80,60,0.6)'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(S / 2 + 2, 160); g.lineTo(S / 2 - 3, 176); g.lineTo(S / 2 + 3, 178); g.stroke();

  // mouth
  g.strokeStyle = '#5a2626'; g.fillStyle = '#7a2e33'; g.lineWidth = 3;
  const my = 200;
  switch (face.mouth) {
    case 'grin': // Asta: big open determined grin
      g.beginPath(); g.moveTo(S / 2 - 18, my - 3); g.quadraticCurveTo(S / 2, my + 16, S / 2 + 18, my - 3); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.fillRect(S / 2 - 13, my - 3, 26, 4); break;
    case 'smirk':
      g.beginPath(); g.moveTo(S / 2 - 12, my + 2); g.quadraticCurveTo(S / 2 + 4, my + 4, S / 2 + 14, my - 4); g.stroke(); break;
    case 'open':
      g.beginPath(); g.ellipse(S / 2, my, 7, 6, 0, 0, Math.PI * 2); g.fill(); break;
    default:
      g.beginPath(); g.moveTo(S / 2 - 10, my); g.lineTo(S / 2 + 10, my); g.stroke();
  }
  if (face.stubble) {
    g.fillStyle = 'rgba(60,40,30,0.35)';
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI, r = 40 + Math.random() * 36;
      const x = S / 2 + Math.cos(a) * r * 0.95, y = 178 + Math.sin(a) * r * 0.75;
      if (y > 185) g.fillRect(x, y, 1.6, 1.6);
    }
  }
  if (face.scar) { g.strokeStyle = 'rgba(170,90,80,0.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(S / 2 - 50, 95); g.lineTo(S / 2 + 55, 175); g.stroke(); }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  if (key) cache.set(key, tex);
  return tex;
}
