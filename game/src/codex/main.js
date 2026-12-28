// Character Codex: orbit each 3D character, preview animations, read the profile.
import '../style.css';
import '../ui/interface.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createCharacter } from '../characters/factory.js';
import { Animator, animParams } from '../characters/animator.js';
import { LOOKS } from '../data/characters/looks.js';
import { CODEX } from '../data/characters/codex.js';
import { buildLobby } from '../world/lobby.js';

const host = document.getElementById('viewer');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', '3D character viewer. Drag to rotate, scroll to zoom. Use the left and right arrow keys to change character.');
renderer.shadowMap.enabled = true;
const hall = buildLobby(), scene = hall.scene, camera = new THREE.PerspectiveCamera(36, 1, 0.05, 320), Y = hall.floorY;
camera.position.set(0.7, Y + 1.35, 4.1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, Y + 0.98, 0);
controls.enableDamping = true;
controls.minDistance = 1.2; controls.maxDistance = 6.5; controls.maxPolarAngle = 1.62; controls.minPolarAngle = 0.7; controls.enablePan = false;
const MOVE_LABELS = { idle: 'Idle', walk: 'Walk', run: 'Run', roll: 'Dodge roll', hurt: 'Hurt',
  attack1: 'Slash 1', attack2: 'Slash 2', attack3: 'Overhead smash', slash: 'Anti Magic slash', thrust: 'Bull Thrust',
  hurricane: 'Black Hurricane', meteorite: 'Black Meteorite', cast: 'Cast spell', enemySwing: 'Heavy swing' };
const DUR = { attack1: 0.45, attack2: 0.45, attack3: 0.7, slash: 0.35, thrust: 0.6, hurricane: 0.9, meteorite: 1.1,
  cast: 0.6, enemySwing: 0.9, hurt: 0.4, roll: 0.36 };

let current = null, anim = null, move = 'idle', moveT = 0;
const p = animParams();
const list = document.querySelector('.codex-list');
const card = document.querySelector('.codex-card');
const moves = document.querySelector('.codex-moves');
const turn = document.querySelector('.codex-turn input');

function el(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

let showing = 0;
const status = el('p', 'codex-status'); status.setAttribute('aria-live', 'polite');
document.querySelector('.codex-panel').insertBefore(status, document.querySelector('.codex-moves'));
async function show(entry) {
  showing = CODEX.indexOf(entry);
  document.body.classList.add('is-loading'); status.textContent = `Building ${LOOKS[entry.id].name}…`;
  if (current) { scene.remove(current.root); current.mesh?.geometry.dispose(); }
  const looks = LOOKS[entry.id];
  current = await createCharacter(entry.id, looks);
  document.body.classList.remove('is-loading');
  anim = new Animator(current);
  p.weaponStance = looks.weapon?.stance ?? 'none';
  current.root.position.y = Y; scene.add(current.root);
  card.replaceChildren(
    el('h2', looks.name),
    el('p', `${entry.group} · ${entry.magic}`, 'codex-meta'),
    el('p', `Height ${Math.round(looks.height * 100)} cm · Grimoire: ${entry.grimoire}`, 'codex-meta'),
    el('p', entry.blurb),
  );
  moves.replaceChildren();
  for (const m of ['idle', 'walk', 'run', 'roll', 'hurt', ...entry.moves]) {
    const b = el('button', MOVE_LABELS[m] || m);
    b.setAttribute('aria-pressed', String(m === 'idle'));
    b.addEventListener('click', () => { move = m; moveT = 0; for (const x of moves.children) x.setAttribute('aria-pressed', String(x === b)); status.textContent = `Playing: ${MOVE_LABELS[m] || m}`; });
    moves.appendChild(b);
  }
  move = 'idle'; status.textContent = 'Playing: Idle';
  for (const li of list.children) { const on = li.dataset.id === entry.id; li.classList.toggle('active', on); li.firstChild.setAttribute('aria-current', on ? 'true' : 'false'); }
}

for (const entry of CODEX) {
  const li = el('li'); li.dataset.id = entry.id;
  const b = el('button', LOOKS[entry.id].name);
  b.addEventListener('click', () => { show(entry); });
  li.appendChild(b); list.appendChild(li);
}

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; const side = w > 760 ? Math.min(400, w * 0.34) : 0; camera.setViewOffset(w, h, side * 0.12, side ? 0 : h * 0.2, w, h); // keep the fighter clear of the panels
}
window.addEventListener('resize', resize);
// arrow keys flip through characters (when focus isn't in a form control)
window.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, select, textarea')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const n = CODEX.length, i = (showing + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
    show(CODEX[i]);
  }
});
resize();
await show(CODEX[0]);

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  moveT += dt;
  p.speed = move === 'walk' ? 4.5 : move === 'run' ? 8 : 0;
  p.action = null; p.roll = -1; p.spin = 0;
  const dur = DUR[move];
  if (dur) {
    const u = (moveT % (dur + 0.5)) / dur; // loop with a short rest between repeats
    if (u <= 1) {
      if (move === 'roll') p.roll = u; else p.action = move;
      p.actionU = u;
      if (move === 'hurricane') p.spin = u * Math.PI * 4;
    }
  }
  if (!anim) return;
  anim.update(dt, p);
  if (turn.checked) current.root.rotation.y += dt * 0.5;
  controls.update(); hall.update(dt, camera);
  renderer.render(scene, camera);
});
