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

  show({ win, stars = 0, time = 0, damageTaken = 0, best = 0 }) {
    this.card.replaceChildren();
    const h = document.createElement('h1'); h.textContent = win ? 'Victory!' : 'Defeated';
    const sub = document.createElement('p'); sub.className = 'subtitle';
    sub.textContent = win ? "Chapter 1: The Boy's Vow, clear" : 'Asta never gives up. Neither should you.';
    this.card.append(h, sub);
    if (win) {
      const s = document.createElement('p'); s.className = 'stars';
      s.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      s.setAttribute('aria-label', `${stars} of 3 stars`);
      const m = document.createElement('p');
      m.textContent = `Time ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')} · Damage taken ${damageTaken} · Best ${best}★`;
      this.card.append(s, m);
    }
    const b = document.createElement('button'); b.className = 'play'; b.textContent = win ? 'Play again' : 'Retry';
    b.addEventListener('click', (e) => { e.stopPropagation(); this.onRetry(); });
    const codex = document.createElement('a'); codex.href = './codex.html'; codex.textContent = 'Character Codex'; codex.className = 'codex-link';
    this.card.append(b, document.createElement('br'), codex);
    this.el.hidden = false;
    document.exitPointerLock?.();
    this.onShow?.(win);
  }
}
