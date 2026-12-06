# CLAUDE.md: Clover Arena

Read this first, then `docs/README.md` (index) and `docs/PLAN.md`. Work one phase at a time.
Story/art/audio/UX/balance docs exist so implementation choices stay consistent: consult them before inventing names, numbers or visuals.

## What this is
A low-poly, anime-styled 3D magic action game for PC (browser, optional desktop wrapper):
a **non-commercial Black Clover fan game** using canon characters and story (Asta first). Never for sale.
Canon facts come from `research/BLACK_CLOVER_RESEARCH.md` (regenerate with `npm run research`), so don't invent lore.
Asta has **no mana** (canon): his kit uses stamina + an Anti Magic gauge; mana is for mage characters only. Plus a standalone
phone-as-motion-controller project in `remote/`.

## Hard constraints (target hardware)
Dev/play machine: Lenovo T470s, Intel Core i5-6300U (2C/4T), Intel HD 520 integrated GPU,
8 GB RAM, 256 GB SSD. Everything must hold ~30 fps minimum at 720p on this machine.
See `docs/PERFORMANCE.md`. When in doubt, choose the cheaper option.

## Stack
- `game/`: three.js + Vite, plain JavaScript (ES modules). No framework. No TypeScript unless asked.
- `remote/`: Node 22, `ws`, `selfsigned`, `qrcode-terminal`, vanilla JS phone page.
- Physics: keep custom and simple (capsule vs. ground/walls) until a phase says otherwise.

## Rules
1. Follow `docs/PLAN.md` phase order. Do not start a phase until the previous acceptance criteria pass.
2. Input goes through the action layer (`game/src/core/input/`). Gameplay code never reads
   keyboard, mouse, or WebSocket directly. See `docs/CONTROLS.md`.
3. No per-frame allocations in hot paths (reuse Vector3/Quaternion, pool projectiles and particles).
4. No real-time shadows except one small directional shadow map, behind a quality flag.
5. No post-processing passes unless in `docs/PERFORMANCE.md` "allowed".
6. Assets: only CC0 / own-made / properly licensed. Record every asset in `assets/CREDITS.md`.
   Never rip, trace or AI-imitate game/anime assets. Write our own dialogue (see `docs/LEGAL_IP.md`).
7. Keep files small and single-purpose. Data (spell stats, enemy stats, balance, dialogue) lives in `game/src/data/`, not inline in logic. Follow `docs/TECH_DECISIONS.md` (ADRs) and `docs/COMBAT_AND_BALANCE.md` numbers.
8. Add or update docs when behavior changes. Keep `docs/PLAN.md` checkboxes current.
9. After each phase: run `npm run build`, confirm the dev server starts, and report what was verified.

## Commands
- `npm install` (repo root, installs both workspaces)
- `npm run dev`: game dev server (http://localhost:5173, also on LAN)
- `npm run remote`: phone remote server (HTTPS, prints QR)
- `npm run build`: production build of the game
- `npm run research`: re-fetch canon research from the Black Clover wiki (Python 3, stdlib only) and rebuild the digest
- `npm test`: unit tests (Vitest) for pure logic

## Definition of done (every phase)
Builds clean, runs at target fps on the T470s profile, acceptance criteria in the plan are met,
docs updated.
