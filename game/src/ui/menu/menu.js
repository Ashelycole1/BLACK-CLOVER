// Front end: opening sequence, main menu, chapter select, character select, settings, pause.
// The live 3D lobby with the squad plays behind it (see game/lobbyStage.js).
// Native <button>s: mouse, keyboard (Tab / arrows / Enter) and screen readers work out of the box.
import { settings } from '../../core/settings.js';
import { CHAPTERS, ROSTER } from '../../data/menu.js';
import { REBINDABLE, loadBindings, saveBinding, resetBindings, keyLabel } from '../../data/bindings.js';
import { ASTA_SKILLS } from '../../data/skills/asta.js';
import { icon } from '../icons.js';
import { starsEl } from '../stars.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8Z"/></svg>';
const COST = Object.fromEntries(ASTA_SKILLS.map((k) => [k.name, k.cost]));
const stars = (c) => +(localStorage.getItem(`clover.${c.id}.stars`) || 0);
const still = (id) => `url("${import.meta.env.BASE_URL}assets/loading/${id}.jpg")`;

export class Menu {
  /** hooks: { onStart(chapterId), onResume(), onRestart(), onQuit(), onScreen(name), sfx } */
  constructor(hooks) {
    this.hooks = hooks;
    this.root = h('div', 'menu-root');
    this.root.innerHTML = `
      <header class="topbar"><span class="wordmark">Clover Arena</span><nav class="tabs" aria-label="Main menu"></nav><span class="star-total"></span></header>
      <aside class="panel"><div class="panel-body"></div></aside>
      <div class="menu-side"></div>
      <p class="menu-legal">Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha. Not affiliated with the rights holders.</p>
      <div class="opening"><p class="opening-credit">A fan-made game</p><p class="opening-credit">No mana. No retreat.</p>
        <h1 class="cut" aria-label="Clover Arena"><span aria-hidden="true">Clover Arena</span><span aria-hidden="true">Clover Arena</span></h1><p class="opening-line"><b>Any key</b>Enter the hall</p></div>`;
    document.body.appendChild(this.root);
    this.body = this.root.querySelector('.panel-body');
    this.side = this.root.querySelector('.menu-side');
    this.screen = null; this.portraits = [];
    const tabs = this.root.querySelector('.tabs');
    for (const [name, label, go] of [['title', 'Play', () => this.title()], ['chapters', 'Story', () => this.chapters()], ['characters', 'Fighters', () => this.characters()], ['codex', 'Codex', () => { location.href = './codex.html'; }], ['settings', 'Settings', () => this.settings(() => this.title())]]) {
      const b = h('button', 'tab', label); b.dataset.tab = name; b.addEventListener('click', go); tabs.append(b);
    }
    const ready = CHAPTERS.filter((c) => c.ready), total = this.root.querySelector('.star-total');
    total.innerHTML = STAR; total.append(`${ready.reduce((n, c) => n + stars(c), 0)} / ${ready.length * 3}`); total.setAttribute('aria-label', 'Stars earned');
    this.root.addEventListener('click', (e) => { if (e.target.closest('button')) hooks.sfx?.ui(); });
  }

  get visible() { return !this.root.hidden; }
  hide() { this.root.hidden = true; }
  showRoot() { this.root.hidden = false; }

  /** Opening: two camera shots of the hall, then the title. Any key or click skips ahead, then enters the menu. */
  async opening() {
    const op = this.root.querySelector('.opening');
    this.root.classList.add('is-opening'); this.hooks.onScreen?.('opening');
    let timer; const step = (ms) => new Promise((resolve) => {
      const done = (e) => { if (e?.repeat) return; clearTimeout(timer); window.removeEventListener('keydown', done); op.removeEventListener('click', done); resolve(); };
      if (ms) timer = setTimeout(done, ms); window.addEventListener('keydown', done); op.addEventListener('click', done);
    });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await step(5400);
    op.classList.add('is-title'); this.hooks.onScreen?.('opening-title');
    await step(0);
    this.root.classList.remove('is-opening'); this.root.classList.add('is-open');
    this.title();
  }

  /** Full-screen briefing while a place takes over from the lobby. hold = stay until done() is called; step(0..1, note) moves the bar. */
  deploy(id, title, place, hold = false) {
    const c = CHAPTERS.find((x) => x.id === id && x.title === title), d = h('div', 'deploy'), t = h('div', 'deploy-body'), bar = h('i'), note = h('span', 'deploy-note', hold ? 'Preparing' : 'Deploying'); d.style.backgroundImage = still(id);
    t.append(h('p', 'kicker', c ? `Chapter ${c.n}, ${place}` : place), h('p', 'headline', title)); if (c?.brief) t.append(h('p', 'lede', c.brief));
    if (c?.goals) { const ol = h('ol', 'deploy-goals'); for (const g of c.goals) ol.append(h('li', null, g)); t.append(ol); }
    const track = h('div', 'deploy-bar'); track.append(bar); t.append(track, note); d.append(t); document.body.append(d);
    const done = () => { bar.style.transform = 'scaleX(1)'; setTimeout(() => { d.classList.add('is-out'); setTimeout(() => d.remove(), 550); }, 250); };
    if (!hold) { requestAnimationFrame(() => d.classList.add('is-timed')); setTimeout(done, 2300); }
    return { step: (u, name) => { bar.style.transform = `scaleX(${u})`; if (name) note.textContent = `Building ${name}`; }, done };
  }

  set(name, build) {
    this.screen = name;
    this.root.dataset.screen = name;
    this.body.replaceChildren(); this.side.replaceChildren();
    build(this.body, this.side);
    for (const t of this.root.querySelectorAll('.tab')) { const on = t.dataset.tab === name; t.classList.toggle('is-on', on); t.toggleAttribute('aria-current', on); }
    this.root.querySelector('.panel').scrollTop = 0; this.root.querySelector('.roster')?.remove(); if (name === 'characters') this.root.append(this.cards);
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
    this.root.classList.remove('in-game');
    this.set('title', (body) => {
      const ready = CHAPTERS.filter((c) => c.ready), next = ready.find((c) => !stars(c)) || ready.find((c) => stars(c) < 3) || ready[0];
      const go = h('button', 'start', 'Start mission'); go.insertAdjacentHTML('beforeend', ARROW); go.addEventListener('click', () => this.hooks.onStart(next.id));
      const modes = h('div', 'modes');
      for (const [label, hint, act] of [['All chapters', `${ready.length} ready to play`, () => this.chapters()], ['Open world', 'Roam freely', () => this.hooks.onExplore?.()], ['Arena', this.arenaHint(), () => this.hooks.onArena()]]) { const b = h('button', 'mode', label); b.append(h('small', null, hint)); b.addEventListener('click', act); modes.append(b); }
      body.append(h('p', 'kicker', `Chapter ${next.n}, ${next.place}`), h('h1', 'headline', next.title), h('p', 'lede', next.brief), go, modes);
    });
  }

  arenaHint() {
    try { const b = JSON.parse(localStorage.getItem('clover.arena.best')); if (b?.score) return `Best: wave ${b.wave}`; } catch { /* none */ }
    return 'Endless waves';
  }

  chapters() {
    this.set('chapters', (body) => {
      body.append(h('h2', 'headline', 'Story'));
      const ol = h('ol', 'chapter-list');
      for (const c of CHAPTERS) {
        const li = h('li', `chapter${c.ready ? '' : ' is-locked'}`);
        const b = h('button', 'chapter-btn');
        b.append(h('span', 'chapter-num', `Chapter ${c.n}`), h('span', 'chapter-name', c.title), h('span', 'chapter-meta', c.ready ? `${c.place}` : 'Coming soon'));
        const best = stars(c);
        if (c.ready && best) b.append(starsEl(best));
        b.disabled = !c.ready; b.style.backgroundImage = still(c.id);
        b.addEventListener('click', () => this.hooks.onStart(c.id));
        li.append(b); ol.append(li);
      }
      body.append(ol);
      this.list(body, [{ label: 'World map', hint: 'The road through the Clover Kingdom', action: () => this.hooks.onMap?.() }, { label: 'Back', action: () => this.title() }]);
    });
  }

  characters(index = 0) {
    const c = ROSTER[index];
    this.cards = h('div', 'roster'); this.cards.setAttribute('role', 'group'); this.cards.setAttribute('aria-label', 'Choose a fighter');
    ROSTER.forEach((r, i) => {
      const b = h('button', `card${i === index ? ' is-current' : ''}${r.playable ? '' : ' is-locked'}`); b.append(h('b', null, r.short), h('span', null, r.playable ? r.magic : 'Coming later'));
      if (this.portraits[i]) b.style.backgroundImage = `url(${this.portraits[i]})`;
      b.setAttribute('aria-pressed', String(i === index)); b.addEventListener('click', () => { this.characters(i); this.cards.children[i].focus(); }); this.cards.append(b);
    });
    this.set('characters', (body, side) => {
      body.append(h('p', 'kicker', `${c.squad}, ${c.magic}`), h('h2', 'headline', c.short), h('p', 'lede', c.bio));
      const list = h('dl', 'char-stats');
      for (const [k, v, note] of c.stats) {
        const row = h('div', 'stat'), dd = h('dd'); row.append(h('dt', null, k));
        if (note) dd.append(h('span', 'stat-note', note));
        else { const bar = h('span', 'stat-bar'); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${Math.round(v * 10)} out of 10`); for (let i = 0; i < 10; i++) bar.append(h('i', i < Math.round(v * 10) ? 'is-on' : null)); dd.append(bar); }
        row.append(dd); list.append(row);
      }
      body.append(list);
      side.append(h('h3', 'side-title', c.playable ? 'Moves' : 'Status'));
      const ul = h('ul', 'move-list');
      for (const [name, key, art, text] of c.moves) {
        const li = h('li', `move${COST[name] ? ' is-skill' : ''}`), i = h('span', 'move-icon'); i.innerHTML = icon(art);
        li.append(i, h('span', 'move-name', name), h('span', 'move-key', key), h('span', 'move-text', COST[name] ? `${text} Costs ${COST[name]} gauge.` : text)); ul.append(li);
      }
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
      body.append(h('h2', 'headline is-small', 'Settings'));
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
      body.append(h('h2', 'headline is-small', 'Controls'), h('p', 'lede', 'Choose an action, then press the new key or mouse button. Esc cancels.'));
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
    this.root.classList.add('is-open', 'in-game');
    this.set('pause', (body) => {
      body.append(h('h2', 'headline', 'Paused'));
      this.list(body, [
        { label: 'Resume', action: () => this.hooks.onResume() },
        { label: 'Settings', action: () => this.settings(() => this.pause()) },
        { label: 'Restart chapter', action: () => this.hooks.onRestart() },
        { label: 'Quit to title', action: () => this.hooks.onQuit() },
      ]);
    });
  }
}
