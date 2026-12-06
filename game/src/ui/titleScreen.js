// Title / pause overlay with the fan-game disclaimer (LEGAL_IP.md) and the controls list.
// Shown whenever the pointer is not locked; clicking it starts or resumes play.

export class TitleScreen {
  constructor(onPlay) {
    this.el = document.createElement('div');
    this.el.className = 'title-screen';
    this.el.innerHTML = `
      <div class="title-card">
        <h1>Clover Arena</h1>
        <p class="subtitle">a Black Clover fan game</p>
        <p class="chapter">Chapter 1: The Boy's Vow</p>
        <button class="play">Click to play</button>
        <table class="controls">
          <tr><td>Move</td><td>W A S D</td></tr>
          <tr><td>Look</td><td>Mouse</td></tr>
          <tr><td>Jump</td><td>Space</td></tr>
          <tr><td>Sprint</td><td>Shift (hold)</td></tr>
          <tr><td>Dodge roll</td><td>Left Alt / C</td></tr>
          <tr><td>Demon-Slayer combo</td><td>Left click (x3)</td></tr>
          <tr><td>Anti Magic slash</td><td>Right click (cuts spells)</td></tr>
          <tr><td>Skills (gauge)</td><td>1 2 3 4</td></tr>
          <tr><td>Black Asta</td><td>V (full gauge)</td></tr>
          <tr><td>Lock on</td><td>T / middle mouse</td></tr>
          <tr><td>Pause</td><td>Esc</td></tr>
          <tr><td>Debug overlay</td><td>F3</td></tr>
        </table>
        <p><a class="codex-link" href="./codex.html">Character Codex</a></p>
        <p class="disclaimer">Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha.
        Not affiliated with or endorsed by the rights holders.</p>
      </div>`;
    document.body.appendChild(this.el);
    this.el.querySelector('.play').addEventListener('click', (e) => { e.stopPropagation(); onPlay(); });
    this.el.addEventListener('click', () => onPlay());
  }

  setPaused(paused, started) {
    this.el.hidden = !paused;
    this.el.querySelector('.play').textContent = started ? 'Click to resume' : 'Click to play';
  }
}
