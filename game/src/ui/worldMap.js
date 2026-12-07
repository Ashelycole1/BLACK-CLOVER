// Clover Kingdom travel map (our own stylised drawing, not the official map): realms as nested regions,
// chapter locations as markers. travel(from, to) animates the route with a clover token, then resolves.
const PLACES = {
  ch1: { name: 'Hage', x: 205, y: 470, realm: 'Forsaken Realm' },
  ch2: { name: 'Magic Knights exam grounds', x: 330, y: 300, realm: 'Noble Realm' },
  ch3: { name: 'Sosshi', x: 120, y: 330, realm: 'Forsaken Realm' },
  ch4: { name: 'Border dungeon', x: 535, y: 250, realm: 'Clover-Diamond border' },
  ch5: { name: 'Royal Capital', x: 350, y: 255, realm: 'Noble Realm' },
};

const svg = (inner) => `<svg viewBox="0 0 680 560" class="wm-svg" role="img" aria-label="Map of the Clover Kingdom">
  <defs>
    <radialGradient id="wmParch" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#f1e6c8"/><stop offset="1" stop-color="#cdb98c"/></radialGradient>
    <pattern id="wmHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="8" stroke="#a88f5e" stroke-width="1" opacity=".35"/></pattern>
  </defs>
  <rect width="680" height="560" fill="url(#wmParch)"/>
  <path d="M95 140 C 160 70, 330 50, 470 85 C 590 115, 640 220, 615 330 C 595 430, 500 520, 350 525 C 200 530, 80 470, 55 360 C 35 270, 45 200, 95 140 Z" fill="#e3d3a8" stroke="#6b5532" stroke-width="3"/>
  <path d="M165 185 C 230 130, 360 120, 450 150 C 530 180, 555 260, 530 330 C 505 400, 420 440, 330 440 C 230 440, 150 395, 135 320 C 125 260, 130 220, 165 185 Z" fill="#d8c48f" stroke="#7a6238" stroke-width="2" stroke-dasharray="6 5"/>
  <path d="M260 215 C 300 190, 390 190, 430 225 C 465 255, 455 310, 410 335 C 365 360, 290 355, 260 320 C 235 290, 235 240, 260 215 Z" fill="#cdb371" stroke="#7a6238" stroke-width="2"/>
  <path d="M615 330 C 640 250, 640 180, 600 140 L 660 110 L 675 360 Z" fill="url(#wmHatch)" stroke="#8a7346" stroke-width="1.5"/>
  <text x="640" y="250" class="wm-region" transform="rotate(90 640 250)">Diamond Kingdom</text>
  <text x="95" y="210" class="wm-region">Forsaken Realm</text>
  <text x="205" y="410" class="wm-region">Common Realm</text>
  <text x="300" y="232" class="wm-region">Noble Realm</text>
  <g class="wm-compass" transform="translate(600 480)"><circle r="26" fill="none" stroke="#6b5532"/><path d="M0 -24 L5 0 L0 24 L-5 0 Z" fill="#6b5532"/><text y="-30" text-anchor="middle">N</text></g>
  ${inner}
</svg>`;

export class WorldMap {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'world-map'; this.el.hidden = true;
    document.body.appendChild(this.el);
  }

  render(current, unlocked, title = 'The Clover Kingdom') {
    const markers = Object.entries(PLACES).map(([id, p]) => {
      const open = unlocked.includes(id), here = id === current;
      return `<g class="wm-place${open ? ' is-open' : ''}${here ? ' is-here' : ''}" transform="translate(${p.x} ${p.y})">
        <circle r="${here ? 9 : 7}"/><text y="-14" text-anchor="middle">${p.name}</text></g>`;
    }).join('');
    this.el.innerHTML = `<div class="wm-card"><h2 class="wm-title"></h2>${svg(`<path class="wm-route" d=""/>${markers}<g class="wm-token" opacity="0"><circle r="11"/><g class="wm-clover">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="2.6" ry="4" cy="-4" transform="rotate(${a})"/>`).join('')}</g></g>`)}
      <p class="wm-caption"></p><button class="play wm-close">Close map</button></div>`;
    this.el.querySelector('.wm-title').textContent = title;
    this.el.querySelector('.wm-close').addEventListener('click', () => { this.el.hidden = true; });
    this.el.hidden = false;
  }

  /** Show the map and animate travel along a curved route. Resolves when the token arrives. */
  travel(from, to, unlocked) {
    const a = PLACES[from], b = PLACES[to];
    this.render(from, unlocked, `Travelling to ${b.name}`);
    this.el.querySelector('.wm-caption').textContent = `${a.name} → ${b.name}, ${b.realm}`;
    this.el.querySelector('.wm-close').hidden = true;
    const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.25, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.25;
    const route = this.el.querySelector('.wm-route'), token = this.el.querySelector('.wm-token');
    route.setAttribute('d', `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`);
    const len = route.getTotalLength();
    route.style.strokeDasharray = `${len}`; route.style.strokeDashoffset = `${len}`;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, dur = reduced ? 300 : 2600;
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        const u = Math.min(1, (now - t0) / dur), e = u * u * (3 - 2 * u);
        route.style.strokeDashoffset = `${len * (1 - e)}`;
        const pt = route.getPointAtLength(len * e);
        token.setAttribute('transform', `translate(${pt.x} ${pt.y})`); token.setAttribute('opacity', '1');
        if (u < 1) requestAnimationFrame(step); else setTimeout(resolve, reduced ? 0 : 600);
      };
      requestAnimationFrame(step);
    });
  }
}
