// Drawn star rating (SVG), replacing unicode glyphs. starsEl(2, 3) -> <span> with 3 stars, 2 filled.
const NS = 'http://www.w3.org/2000/svg';
const PATH = 'M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z';

export function starsEl(filled, total = 3, cls = 'chapter-stars') {
  const wrap = document.createElement('span');
  wrap.className = cls; wrap.setAttribute('role', 'img'); wrap.setAttribute('aria-label', `${filled} of ${total} stars`);
  for (let i = 0; i < total; i++) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', `star${i < filled ? ' is-on' : ''}`);
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', PATH); p.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(p); wrap.appendChild(svg);
  }
  return wrap;
}
