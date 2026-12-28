// Runs the lobby while the menus are open: the squad lined up on the dais, and a camera that glides between shots
// ('opening' = wide on the hall, 'squad' = the line-up, 'focus' = one fighter).
import { Vector3, PerspectiveCamera } from 'three';
import { buildLobby } from '../world/lobby.js';
import { Animator, animParams } from '../characters/animator.js';

const SPOTS = [[0.15, 1.15, 0], [-1.0, 0.25, 0.16], [1.25, 0.25, -0.14], [2.3, -0.55, -0.28]]; // x, z, turn
const SHOW = [['idle', 2.4], ['attack1', 0.5], ['attack2', 0.5], ['attack3', 0.8], ['idle', 1.4], ['thrust', 0.7]];
const _p = new Vector3(), _l = new Vector3(), _v = new Vector3();

export class LobbyStage {
  /** roster = [{ id, name, note }]; create(id) -> Promise<character>. */
  constructor(roster, looks, create, onPick) {
    this.hall = buildLobby(); this.camera = new PerspectiveCamera(38, 16 / 9, 0.1, 320); this.t = 0; this.shot = 'opening'; this.focus = 0; this.first = true; this.look = new Vector3();
    this.plates = document.createElement('div'); this.plates.className = 'lobby-plates';
    this.members = roster.slice(0, SPOTS.length).map((r, i) => {
      const b = document.createElement('button'); b.className = 'plate'; b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = r.short; b.lastChild.textContent = r.playable ? 'Ready' : 'In development'; b.classList.toggle('is-ready', !!r.playable);
      b.setAttribute('aria-label', `View ${r.name}`); b.addEventListener('click', () => onPick(i)); this.plates.append(b);
      return { id: r.id, plate: b, spot: SPOTS[i], h: null, playable: r.playable };
    });
    this.ready = Promise.all(this.members.map(async (m) => {
      m.h = await create(m.id); m.anim = new Animator(m.h); m.p = animParams(); m.p.weaponStance = looks[m.id].weapon?.stance ?? 'none';
      m.h.root.position.set(m.spot[0], this.hall.floorY, m.spot[1]); m.h.root.rotation.y = m.spot[2]; this.hall.scene.add(m.h.root);
    }));
  }

  /** @param {'opening'|'squad'|'focus'} shot */
  setShot(shot, focus = this.focus) { if (focus !== this.focus) this.showT = 0; if (shot === 'opening') { this.openT = 0; this.first = true; } if (shot === 'opening-title') this.first = true; this.shot = shot; this.focus = focus; }

  update(dt) {
    this.t += dt; const c = this.camera, m = this.members[this.focus], sway = Math.sin(this.t * 0.22), w = window.innerWidth, h = window.innerHeight, narrow = w / h < 1.15;
    if (this.shot === 'opening') { // two film shots: low along the runes, then a slow push past the front fighter
      this.openT += dt; const a = this.openT / 2.7, b = a - 1;
      if (a < 1) { _p.set(-3.4 + a * 1.5, 0.5, 4.6); _l.set(0.2, 1.0, 0); } else { _p.set(1.35 - b * 0.35, 1.0 + b * 0.15, 3.1 - b * 0.35); _l.set(0.1, 1.45, 1); }
      this.first = true; // hard cut, no easing between shots
    } else if (this.shot === 'opening-title') { _p.set(sway * 0.4, 1.7, 8.6); _l.set(0, 2.5, -4); }
    else if (this.shot === 'focus') { _p.set(m.spot[0] - 0.55 + sway * 0.12, 1.62, m.spot[1] + 3.1); _l.set(m.spot[0] - (narrow ? 0 : 0.5), narrow ? 0.9 : 1.2, m.spot[1]); }
    else { _p.set(-0.7 + sway * 0.3, 1.6, narrow ? 9 : 6.3); _l.set(narrow ? 0.6 : -0.45, narrow ? 0.6 : 1.62, 0); }
    const k = this.first ? 1 : 1 - Math.exp(-dt * 2.4); this.first = false;
    c.position.lerp(_p, k); this.look.lerp(_l, k); c.aspect = w / h; c.updateProjectionMatrix(); c.lookAt(this.look); c.updateMatrixWorld();
    this.hall.update(dt, c);
    // the chosen fighter shows a few moves
    this.showT = (this.showT ?? 0) + dt; let s = this.showT % SHOW.reduce((a, b) => a + b[1], 0), i = 0; while (s > SHOW[i][1]) s -= SHOW[i++][1];
    this.members.forEach((q, n) => {
      if (!q.h) return;
      q.h.root.visible = this.shot !== 'focus' || n === this.focus; // the chosen fighter stands alone
      const on = this.shot === 'focus' && n === this.focus && SHOW[i][0] !== 'idle';
      q.p.action = on ? (q.playable ? SHOW[i][0] : i === 1 || i === 2 ? null : 'cast') : null; q.p.actionU = s / SHOW[i][1]; q.anim.update(dt, q.p);
      const show = this.shot === 'squad'; q.plate.hidden = !show; if (!show) return;
      _v.set(q.spot[0], this.hall.floorY + q.h.looks.height + 0.3, q.spot[1]).project(c); q.plate.style.transform = `translate(-50%, -100%) translate(${((_v.x + 1) / 2) * w}px, ${((1 - _v.y) / 2) * h}px)`;
    });
  }

  /** Head-and-shoulders pictures of the squad for the fighter cards, taken with the live renderer. */
  portraits(renderer) {
    const cam = new PerspectiveCamera(19, renderer.domElement.width / renderer.domElement.height, 0.1, 320), src = renderer.domElement, out = document.createElement('canvas'); out.width = 248; out.height = 312;
    const g = out.getContext('2d'), all = this.members.map((m) => {
      for (const q of this.members) q.h.root.visible = q === m;
      m.anim.update(0.016, m.p); const y = this.hall.floorY + m.h.looks.height * 0.88, [x, z, turn] = m.spot, a = turn + 0.35;
      cam.position.set(x + Math.sin(a) * 2.1, y + 0.05, z + Math.cos(a) * 2.1); cam.lookAt(x, y, z); cam.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; renderer.render(this.hall.scene, cam);
      const w = src.height * (out.width / out.height); g.drawImage(src, (src.width - w) / 2, 0, w, src.height, 0, 0, out.width, out.height); return out.toDataURL('image/jpeg', 0.85);
    });
    for (const q of this.members) q.h.root.visible = true; return all;
  }

  dispose() { this.hall.dispose(); this.plates.remove(); }
}
