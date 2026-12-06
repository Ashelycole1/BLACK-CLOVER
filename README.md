# Clover Arena

**A Black Clover fan game.** Play as Asta, the boy with no magic, in a low-poly 3D action game built with
three.js to run well on modest laptops. Play with keyboard + mouse, or turn your phone into a motion remote.

> Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha (anime: Studio Pierrot).
> Not affiliated with or endorsed by the rights holders. Never for sale. All art, music and dialogue are original fan work.

## Quick start
```
npm install
npm run dev        # game at http://localhost:5173
npm run remote     # optional: phone remote (HTTPS + QR code)
npm run research   # optional: refresh canon research (Python 3)
```
Requires Node.js 22.12+. Controls: WASD move, mouse look (click to lock), Space jump, Shift sprint,
Ctrl/Alt dodge, F3 debug overlay.

## Project layout
```
game/    three.js game (Vite)
remote/  standalone phone-remote project (relay server + phone page)
docs/    plan, architecture, controls, performance budget, remote protocol
assets/  models, textures, audio (+ CREDITS.md)
research/ wiki research scripts + generated canon digest
```
Start with `CLAUDE.md`, then `docs/README.md` (documentation index) and `docs/PLAN.md`.
