import { starsEl } from './stars.js';

// Victory / defeat screen with a Star Awards-style rating (stars per chapter, best kept in localStorage).

export class ResultScreen {
  constructor(onRetry) {
    this.el = document.createElement('div');
    this.el.className = 'result-screen';
    this.el.hidden = true;
    this.card = document.createElement('div'); this.card.className = 'title-card';
    this.el.appendChild(this.card);
    document.body.appendChild(this.el);
    this.onRetry = onRetry;
  }

  /** Arena results: score, wave reached, personal best. */
  showArena({ score, wave, best, isBest }) {
    this.card.replaceChildren();
    const h = document.createElement('h1'); h.textContent = isBest ? 'New best!' : 'Arena over';
    const sub = document.createElement('p'); sub.className = 'subtitle'; sub.textContent = `You reached wave ${wave}`;
    const s = document.createElement('p'); s.className = 'stars'; s.textContent = score.toLocaleString();
    const m = document.createElement('p'); m.textContent = `Best: ${best.score.toLocaleString()} points, wave ${best.wave}`;
    const b = document.createElement('button'); b.className = 'play'; b.textContent = 'Try again';
    b.addEventListener('click', (e) => { e.stopPropagation(); this.onRetry(); });
    this.card.append(h, sub, s, m, b);
    this.el.hidden = false;
    document.exitPointerLock?.();
    this.onShow?.(false);
  }

  show({ win, stars = 0, time = 0, damageTaken = 0, best = 0, title = '', next = null }) {
    this.card.replaceChildren();
    const h = document.createElement('h1'); h.textContent = win ? 'Victory!' : 'Defeated';
    const sub = document.createElement('p'); sub.className = 'subtitle';
    sub.textContent = win ? `${title || 'Chapter'}, clear` : 'Asta never gives up. Neither should you.';
    this.card.append(h, sub);
    if (win) {
      const s = starsEl(stars, 3, 'stars');
      const m = document.createElement('p');
      m.className = 'result-facts'; for (const [k, v] of [['Time', `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`], ['Damage taken', damageTaken], ['Best', `${best} of 3 stars`]]) { const c = document.createElement('span'), n = document.createElement('b'); n.textContent = v; c.append(n, k); m.append(c); }
      this.card.append(s, m);
    }
    const b = document.createElement('button'); b.className = 'play'; b.textContent = win ? 'Play again' : 'Retry';
    b.addEventListener('click', (e) => { e.stopPropagation(); this.onRetry(); });
    if (win && next && this.onNext) { // continue the story: travel on the world map
      const n = document.createElement('button'); n.className = 'play'; n.textContent = 'Continue the journey';
      n.addEventListener('click', (e) => { e.stopPropagation(); this.onNext(next); });
      this.card.append(n, document.createElement('br'));
    }
    const roam = document.createElement('button'); roam.className = 'play is-quiet'; roam.textContent = 'Explore the world'; roam.addEventListener('click', (e) => { e.stopPropagation(); this.onExplore?.(); });
    const codex = document.createElement('a'); codex.href = './codex.html'; codex.textContent = 'Character Codex'; codex.className = 'codex-link';
    this.card.append(b, roam, document.createElement('br'), codex);
    this.el.hidden = false;
    document.exitPointerLock?.();
    this.onShow?.(win);
  }
}
