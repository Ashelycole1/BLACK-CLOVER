// Front end: opening sequence, main menu, chapter select, character select, settings, pause.
// Presented as a grimoire page on the left; the live 3D village plays behind it (see game/menuCamera.js).
// Native <button>s: mouse, keyboard (Tab / arrows / Enter) and screen readers work out of the box.
import { settings } from '../../core/settings.js';
import { CHAPTERS, ROSTER } from '../../data/menu.js';
import { REBINDABLE, loadBindings, saveBinding, resetBindings, keyLabel } from '../../data/bindings.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** The five-leaf clover (Asta's grimoire) as one SVG path: five heart-shaped leaves around a centre. */
function cloverSVG() {
  const leaves = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 360 - 90;
    leaves.push(`<path class="leaf" transform="rotate(${a} 50 50)" d="M50 50 C 47 40, 36 34, 38 25 C 40 17, 49 19, 50 25 C 51 19, 60 17, 62 25 C 64 34, 53 40, 50 50 Z"/>`);
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="clover">${leaves.join('')}<path class="stem" d="M50 52 Q 54 70 47 88"/></svg>`;
}

export class Menu {
  /** hooks: { onStart(chapterId), onResume(), onRestart(), onQuit(), onScreen(name), sfx } */
  constructor(hooks) {
    this.hooks = hooks;
    this.root = h('div', 'menu-root');
    this.root.innerHTML = `
      <div class="opening" aria-hidden="true"><div class="opening-clover">${cloverSVG()}</div></div>
      <aside class="grimoire" aria-live="polite">
        <div class="grimoire-crest">${cloverSVG()}</div>
        <div class="grimoire-body"></div>
      </aside>
      <div class="menu-side"></div>
      <p class="menu-legal">Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha. Not affiliated with the rights holders.</p>`;
    document.body.appendChild(this.root);
    this.body = this.root.querySelector('.grimoire-body');
    this.side = this.root.querySelector('.menu-side');
    this.screen = null;
    this.root.addEventListener('click', (e) => { if (e.target.closest('button')) hooks.sfx?.ui(); });
  }

  get visible() { return !this.root.hidden; }
  hide() { this.root.hidden = true; }
  showRoot() { this.root.hidden = false; }

  /** Opening: clover draws itself, the cover opens, title rises. Any key / click skips. */
  async opening() {
    const op = this.root.querySelector('.opening');
    this.root.classList.add('is-opening');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    await new Promise((resolve) => {
      const done = () => { window.removeEventListener('keydown', done); op.removeEventListener('click', done); resolve(); };
      setTimeout(done, reduced ? 300 : 3200);
      window.addEventListener('keydown', done); op.addEventListener('click', done);
    });
    this.root.classList.remove('is-opening');
    this.root.classList.add('is-open');
    this.title();
  }

  set(name, build) {
    this.screen = name;
    this.root.dataset.screen = name;
    this.body.replaceChildren(); this.side.replaceChildren();
    build(this.body, this.side);
    this.hooks.onScreen?.(name);
    this.body.querySelector('button')?.focus({ preventScroll: true });
  }

  list(parent, items) {
    const nav = h('nav', 'menu-list');
    for (const it of items) {
      const b = h('button', 'menu-item');
      b.append(h('span', 'menu-item-name', it.label));
      if (it.hint) b.append(h('span', 'menu-item-hint', it.hint));
      if (it.disabled) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
      b.addEventListener('click', it.action);
      nav.append(b);
    }
    parent.append(nav);
    return nav;
  }

  title() {
    this.set('title', (body) => {
      body.append(h('h1', 'game-title', 'Clover Arena'), h('p', 'game-sub', 'A Black Clover fan game'));
      this.list(body, [
        { label: 'Story', hint: 'Chapter 1 is ready to play', action: () => this.chapters() },
        { label: 'Arena', hint: this.arenaHint(), action: () => this.hooks.onArena() },
        { label: 'Characters', hint: 'Profiles and moves', action: () => this.characters() },
        { label: 'Character Codex', hint: 'Turn every model in 3D', action: () => { location.href = './codex.html'; } },
        { label: 'Settings', action: () => this.settings(() => this.title()) },
      ]);
    });
  }

  arenaHint() {
    try { const b = JSON.parse(localStorage.getItem('clover.arena.best')); if (b?.score) return `Best: wave ${b.wave}, ${b.score.toLocaleString()} pts`; } catch { /* none */ }
    return 'Endless waves, beat your score';
  }

  chapters() {
    this.set('chapters', (body) => {
      body.append(h('h2', 'page-title', 'Story'), h('p', 'page-lede', 'Follow Asta from the church in Hage to the Magic Knights.'));
      const ol = h('ol', 'chapter-list');
      for (const c of CHAPTERS) {
        const li = h('li', `chapter${c.ready ? '' : ' is-locked'}`);
        const b = h('button', 'chapter-btn');
        b.append(h('span', 'chapter-num', String(c.n)), h('span', 'chapter-name', c.title), h('span', 'chapter-meta', c.ready ? `${c.place}` : 'Coming soon'));
        const best = +(localStorage.getItem(`clover.${c.id}.stars`) || 0);
        if (c.ready && best) b.append(h('span', 'chapter-stars', '★'.repeat(best) + '☆'.repeat(3 - best)));
        b.disabled = !c.ready;
        b.addEventListener('click', () => this.hooks.onStart(c.id));
        li.append(b); ol.append(li);
      }
      body.append(ol);
      this.list(body, [{ label: 'World map', hint: 'The road through the Clover Kingdom', action: () => this.hooks.onMap?.() }, { label: 'Back', action: () => this.title() }]);
    });
  }

  characters(index = 0) {
    const c = ROSTER[index];
    this.set('characters', (body, side) => {
      body.append(h('h2', 'page-title', c.name), h('p', 'char-squad', `${c.magic}, ${c.squad}`));
      body.append(h('p', 'page-lede', c.bio));
      const stats = h('dl', 'char-stats');
      for (const [k, v, note] of c.stats) {
        const row = h('div', 'stat');
        row.append(h('dt', null, k));
        const dd = h('dd');
        const bar = h('span', 'stat-bar'); bar.style.setProperty('--v', String(v));
        dd.append(bar); if (note) dd.append(h('span', 'stat-note', note));
        row.append(dd); stats.append(row);
      }
      body.append(stats);
      const strip = h('div', 'roster');
      ROSTER.forEach((r, i) => {
        const b = h('button', `roster-tile${i === index ? ' is-current' : ''}${r.playable ? '' : ' is-locked'}`, r.short);
        b.setAttribute('aria-label', `${r.name}${r.playable ? '' : ' (not playable yet)'}`);
        b.addEventListener('click', () => this.characters(i));
        strip.append(b);
      });
      body.append(strip);
      this.list(body, [{ label: 'Back', action: () => this.title() }]);
      // right edge: move list
      side.append(h('h3', 'side-title', c.playable ? 'Moves' : 'Status'));
      const ul = h('ul', 'move-list');
      for (const [name, how] of c.moves) { const li = h('li'); li.append(h('span', 'move-name', name), h('span', 'move-key', how)); ul.append(li); }
      side.append(ul);
    });
    this.hooks.onCharacter?.(c);
  }

  settings(back) {
    const seg = (label, key, options) => {
      const row = h('div', 'set-row'); row.append(h('span', 'set-label', label));
      const g = h('div', 'segmented'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', label);
      for (const [val, text] of options) {
        const b = h('button', 'seg', text); b.setAttribute('role', 'radio');
        const on = settings.get(key) === val; b.setAttribute('aria-checked', String(on)); b.classList.toggle('is-on', on);
        b.addEventListener('click', () => { settings.set(key, val); this.settings(back); });
        g.append(b);
      }
      row.append(g); return row;
    };
    const slider = (label, key, min, max, step) => {
      const row = h('label', 'set-row'); row.append(h('span', 'set-label', label));
      const inp = h('input', 'set-slider'); Object.assign(inp, { type: 'range', min, max, step, value: settings.get(key) });
      inp.addEventListener('input', () => settings.set(key, +inp.value));
      row.append(inp); return row;
    };
    this.set('settings', (body) => {
      body.append(h('h2', 'page-title', 'Settings'));
      const f = h('div', 'settings');
      f.append(
        seg('Graphics', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]),
        seg('Difficulty', 'difficulty', [['story', 'Story'], ['normal', 'Normal'], ['challenge', 'Challenge']]),
        slider('Master volume', 'masterVolume', 0, 1, 0.05),
        slider('Music', 'musicVolume', 0, 1, 0.05),
        slider('Sound effects', 'sfxVolume', 0, 1, 0.05),
        slider('Look sensitivity', 'mouseSensitivity', 0.3, 2.5, 0.05),
        seg('Invert look', 'invertY', [[false, 'Off'], [true, 'On']]),
        seg('Screen shake', 'screenShake', [[true, 'On'], [false, 'Off']]),
        seg('Damage numbers', 'damageNumbers', [[true, 'On'], [false, 'Off']]),
        seg('Frame counter', 'showFps', [[false, 'Off'], [true, 'On']]),
      );
      body.append(f);
      this.list(body, [{ label: 'Controls', hint: 'Change keys and buttons', action: () => this.controls(() => this.settings(back)) }, { label: 'Done', action: back }]);
    });
  }

  /** Rebind screen: click an action, then press a key or mouse button. */
  controls(back) {
    this.set('controls', (body) => {
      body.append(h('h2', 'page-title', 'Controls'), h('p', 'page-lede', 'Choose an action, then press the new key or mouse button. Esc cancels.'));
      const b = loadBindings();
      const list = h('div', 'rebind-list');
      for (const [action, label] of REBINDABLE) {
        const row = h('button', 'rebind');
        row.append(h('span', 'rebind-name', label), h('span', 'rebind-key', keyLabel(b[action]?.[0])));
        row.addEventListener('click', () => {
          row.classList.add('is-listening'); row.lastChild.textContent = 'Press a key…';
          const done = (code) => {
            window.removeEventListener('keydown', onKey, true); window.removeEventListener('mousedown', onMouse, true);
            if (code && saveBinding(action, code)) this.hooks.onBindings?.();
            this.controls(back);
          };
          const onKey = (e) => { e.preventDefault(); e.stopPropagation(); done(e.code === 'Escape' ? null : e.code); };
          const onMouse = (e) => { if (e.target.closest('.rebind') === row && e.button === 0) return; e.preventDefault(); done(`Mouse${e.button}`); };
          setTimeout(() => { window.addEventListener('keydown', onKey, true); window.addEventListener('mousedown', onMouse, true); }, 0);
        });
        list.append(row);
      }
      body.append(list);
      this.list(body, [
        { label: 'Reset to defaults', action: () => { resetBindings(); this.hooks.onBindings?.(); this.controls(back); } },
        { label: 'Done', action: back },
      ]);
    });
  }

  pause() {
    this.showRoot();
    this.root.classList.add('is-open');
    this.set('pause', (body) => {
      body.append(h('h2', 'page-title', 'Paused'));
      this.list(body, [
        { label: 'Resume', action: () => this.hooks.onResume() },
        { label: 'Settings', action: () => this.settings(() => this.pause()) },
        { label: 'Restart chapter', action: () => this.hooks.onRestart() },
        { label: 'Quit to title', action: () => this.hooks.onQuit() },
      ]);
    });
  }
}
