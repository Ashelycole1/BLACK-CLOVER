// Free-roam interface: compass strip, place cards, interaction prompt and the travel map (drawn from data/world.js).
import { WORLD, REGIONS, ROADS, RIVER, LAKES, SITES } from '../data/world.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const SPAN = 1.9, WIDTH = 520; // compass: radians shown, pixels

export class ExploreHud {
  constructor(save, onTravel, onClose) {
    this.save = save; this.onTravel = onTravel;
    this.root = el('div', 'ex'); this.root.hidden = true; document.body.append(this.root);
    this.strip = el('div', 'ex-compass'); this.strip.setAttribute('aria-hidden', 'true'); this.marks = new Map();
    this.place = el('div', 'ex-card'); this.place.setAttribute('role', 'status'); this.ask = el('div', 'ex-prompt'); this.ask.hidden = true;
    this.root.append(this.strip, this.place, this.ask);
    this.sheet = el('div', 'ex-map'); this.sheet.hidden = true; this.sheet.setAttribute('role', 'dialog'); this.sheet.setAttribute('aria-label', 'World map'); document.body.append(this.sheet);
    addEventListener('keydown', (e) => { if (!this.sheet.hidden && !e.repeat && (e.code === 'Escape' || e.code === 'KeyM')) { e.preventDefault(); onClose(); } });
    this.onClose = onClose;
    for (const [t, a] of [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]]) this.mark(t, 'is-dir', t).angle = a;
  }

  show(on) { this.root.hidden = !on; }
  mark(key, cls, text) { let m = this.marks.get(key); if (!m) { m = { e: el('span', `ex-mark ${cls}`, text), angle: null, x: null }; this.strip.append(m.e); this.marks.set(key, m); } return m; }

  card(title, sub) { this.place.replaceChildren(el('b', null, title), el('span', null, sub)); this.place.classList.remove('is-in'); void this.place.offsetWidth; this.place.classList.add('is-in'); }
  prompt(text) { if (text === this.asked) return; this.asked = text; this.ask.hidden = !text; if (text) this.ask.replaceChildren(el('kbd', null, 'G'), el('span', null, text)); }

  compass(me, camYaw, beacons, save) {
    const put = (m, angle, dist) => {
      let d = angle - (-camYaw); d = Math.atan2(Math.sin(d), Math.cos(d)); const x = Math.round((d / SPAN) * WIDTH);
      if (x !== m.x) { m.x = x; const on = Math.abs(d) < SPAN / 2; m.e.style.transform = `translateX(${x}px)`; m.e.style.opacity = on ? String(1 - Math.pow(Math.abs(d) / (SPAN / 2), 4)) : '0'; }
      if (dist != null) { const t = Math.round(dist / 5) * 5; if (t !== m.dist) { m.dist = t; m.e.dataset.m = `${t} m`; } }
    };
    const to = (o) => Math.atan2(o.x - me.x, -(o.z - me.z)); // 0 = north (-z), clockwise
    for (const m of this.marks.values()) if (m.angle != null) put(m, m.angle);
    for (const b of beacons) put(this.mark(b.chapter.id, 'is-mission', String(b.chapter.n)), to(b), Math.hypot(b.x - me.x, b.z - me.z));
    for (const s of SITES) { const d = Math.hypot(s.x - me.x, s.z - me.z), m = this.mark(s.id, `is-${s.kind}`, ''); m.e.hidden = d > 130 || s.kind === 'crossing'; m.e.classList.toggle('is-done', save.camps.has(s.id) || save.shrines.has(s.id)); if (!m.e.hidden) put(m, to(s), d); }
  }

  /** Open the map at `me`, or close it with null. */
  map(me, yaw = 0, progress = {}, canTravel = true) {
    this.sheet.hidden = !me; if (!me) return;
    const c = el('canvas'); c.width = c.height = 900; this.draw(c.getContext('2d'), 900, me, yaw);
    const board = el('div', 'ex-board'), side = el('div', 'ex-side'), pins = el('div', 'ex-pins'); board.append(c, pins);
    const pin = (id, name, x, z, open, cls) => { const b = el('button', `ex-pin ${cls}`, name); b.style.left = `${(x / WORLD.half / 2 + 0.5) * 100}%`; b.style.top = `${(z / WORLD.half / 2 + 0.5) * 100}%`; b.disabled = !open || !canTravel; b.addEventListener('click', () => this.onTravel(id)); pins.append(b); };
    for (const id in REGIONS) pin(id, REGIONS[id].title, REGIONS[id].x, REGIONS[id].z, this.save.regions.has(id), 'is-region');
    for (const s of SITES) if (s.kind !== 'crossing') pin(s.id, s.name, s.x, s.z, this.save.shrines.has(s.id), `is-${s.kind}${this.save.camps.has(s.id) || this.save.shrines.has(s.id) ? ' is-done' : ''}`);
    side.append(el('h2', 'headline', 'World map'), el('p', 'lede', canTravel ? 'Choose a place you have visited or a shrine you have woken to travel there.' : 'Finish the fight before you travel.'));
    const dl = el('dl', 'ex-progress'); for (const [k, label] of [['camps', 'Camps cleared'], ['pages', 'Lost pages'], ['shrines', 'Shrines woken']]) { const row = el('div'); row.append(el('dt', null, label), el('dd', null, `${progress[k][0]} / ${progress[k][1]}`)); dl.append(row); }
    const back = el('button', 'play', 'Back to the road'); back.addEventListener('click', this.onClose); side.append(dl, back);
    this.sheet.replaceChildren(side, board); back.focus();
  }

  draw(g, S, me, yaw) {
    const X = (v) => (v / (WORLD.half * 2) + 0.5) * S, k = S / (WORLD.half * 2), line = (pts, w, col, dash = []) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)))); g.stroke(); g.setLineDash([]); };
    g.fillStyle = '#1b2124'; g.fillRect(0, 0, S, S); g.lineJoin = g.lineCap = 'round';
    const sn = g.createRadialGradient(X(REGIONS.snow.x), X(REGIONS.snow.z), 20, X(REGIONS.snow.x), X(REGIONS.snow.z), 150 * k); sn.addColorStop(0, '#5d6d79'); sn.addColorStop(1, 'rgba(93,109,121,0)'); g.fillStyle = sn; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(236,238,237,0.05)'; g.lineWidth = 1; for (let i = 0; i <= 12; i++) { const p = (i / 12) * S; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(236,238,237,${0.03 + i * 0.012})`; g.lineWidth = 1.5; const o = 4 + i * 5; g.strokeRect(o, o, S - o * 2, S - o * 2); }
    line(RIVER.pts, RIVER.w * k * 1.2, '#4d7f93'); for (const l of LAKES) { g.fillStyle = l.ice ? '#a9cbd8' : '#4d7f93'; g.beginPath(); g.arc(X(l.x), X(l.z), l.r * k, 0, 7); g.fill(); }
    for (const r of ROADS) { line(r.pts, 7, '#0d1012'); line(r.pts, 3, '#b9b5a4', [12, 7]); }
    for (const id in REGIONS) { const r = REGIONS[id], h = (id === 'capital' ? 54 : id === 'village' ? 46 : 42) * k; g.fillStyle = '#343c40'; g.fillRect(X(r.x) - h, X(r.z) - h, h * 2, h * 2); g.strokeStyle = '#eceeed'; g.lineWidth = id === 'capital' ? 5 : 2; g.strokeRect(X(r.x) - h, X(r.z) - h, h * 2, h * 2); }
    g.save(); g.translate(X(me.x), X(me.z)); g.rotate(Math.PI - yaw); g.fillStyle = '#d3f04a'; g.strokeStyle = '#0b0d0f'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 12); g.lineTo(0, 5); g.lineTo(-12, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
}
