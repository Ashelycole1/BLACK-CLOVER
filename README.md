# Clover Arena: a Black Clover fan game

**Play as Asta, the boy born with no magic, in a 3D anime action game that runs in your browser,
even on an old laptop with integrated graphics.** Cut spells apart with Anti Magic, chain the Demon-Slayer combo,
fill your gauge and go **Black Asta**. Chapter 1, *The Boy's Vow*, is fully playable: defend Hage and defeat Revchi Salik.

> Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha (anime: Studio Pierrot).
> Not affiliated with or endorsed by the rights holders. Never for sale. All art, music and dialogue are original fan work.

![Main menu](docs/media/main-menu.jpg)

![Character select](docs/media/character-select.jpg)

![Hage at dusk](docs/media/hage-village.png)

## Features
- **Asta's Anti Magic kit:** 3-hit Demon-Slayer combo, Anti Magic slash that destroys spells, Bull Thrust, Black Slash,
  Black Hurricane, Black Meteorite, and the Black Asta transformation. Canon move names come from our research scripts.
- **Readable, punchy combat:** telegraphed enemy attacks, hit-stop, knockback, screen shake, lock-on, perfect dodges.
- **Boss: Revchi Salik:** chain lash (parry it!), chain bind, a chain shield that Anti Magic shatters, and a second phase.
- **Anime-style world and characters:** painted textures, cel shading, painted faces. Drop in **VRoid** (`.vrm`) models for
  hand-made anime characters ([guide](docs/CHARACTER_MODELS.md)).
- **Arena mode:** endless escalating waves, Revchi returns every 5th wave, score and personal best.
- **A living village:** Sister Lily, Yuno and the Hage orphans and farmers wander, take shelter during fights and cheer your wins.
- **Anime VFX:** layered slash arcs, star sparks, grimoire magic circles, Revchi's real chain whip, a Black Asta flame aura, speed lines.
- **Boss intro cinematic** with an anime title card.
- **Props modeled in code** with [Forma](docs/FORMA_MODELS.md): the Demon-Slayer Sword, Asta's floating grimoire, chain pillars.
- **Character Codex** (`/codex.html`): orbit every character and preview their moves.
- **Built for weak hardware:** 60 fps on an Intel HD 520 (about 30 draw calls).
- **Designer front end:** an animated grimoire opening, chapter select, a 3D character select, pause and settings.
- **Original soundtrack:** procedural menu, battle and boss themes. No audio files, nothing to license.
- **Phone as controller:** `npm run remote`, scan the QR code, play ([remote/README.md](remote/README.md)).
- **Session recorder:** F9 video, F8 screenshots, `?demo` autopilot for trailers ([guide](docs/RECORDING.md)).

## Play
**Windows:** double-click `PLAY.bat` (or `REMOTE.bat` to use your phone as the controller).

Or from a terminal **in this folder**:
```
npm install
npm run dev        # http://localhost:5173  (Character Codex: /codex.html)
```
Requires Node.js 22.12+.

| Action | Keys |
|--------|------|
| Move / look | WASD / mouse (click to lock) |
| Combo / Anti Magic slash | Left click (or J) / Right click (or K) |
| Skills | 1 2 3 4 (spend gauge) |
| Black Asta | V (full gauge) |
| Dodge / jump / sprint | Alt or C / Space / Shift |
| Lock on | T or middle mouse |

## Project layout
```
game/      three.js game (Vite): src/characters, combat, enemies, world, ui, dev (recorder)
research/  wiki research scripts + generated canon digests (npm run research)
remote/    phone-as-controller project (Phase 5)
docs/      design, story bible, combat, plan, legal, devlog
recordings/ local session clips (git-ignored)
```
Start with `CLAUDE.md`, then `docs/README.md` and `docs/PLAN.md`. Progress is logged in [docs/DEVLOG.md](docs/DEVLOG.md).
