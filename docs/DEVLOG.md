# Devlog

One entry per build session. Clips live in `recordings/` (local, git-ignored); upload them with the post text below.

## Session 5 (2026-12-06): Kenney's CC0 props move into Hage
- **Imported CC0 assets:** 27 props from Kenney's Fantasy Town Kit 2.0: market stalls with awnings, carts, lanterns, banners,
  stylised trees, rocks, hedges, a fountain on the square, and a windmill and watermill beyond the walls. They're auto-placed and cel-shaded to match.
- **Fixed:** "Auto" graphics no longer drops the resolution because of the one-off loading hitch.
- 60 draw calls, about 109k triangles, 60 fps on the HD 520.
- Clip: `recordings/demo-2026-12-06-19-00-48.webm`. Still: `docs/media/market-square.jpg`
- **Post:** "Black Clover fan game devlog #5: Hage got a market day. Stalls, banners, a fountain and a windmill on the hills (free CC0 art by Kenney).
  Open source: github.com/Ashelycole1/BLACK-CLOVER. Fan-made, non-commercial."

## Session 4 (2026-12-06): Front end, music, phone remote
- **Opening + menus:** a gold five-leaf clover draws itself and the grimoire opens. The main menu is an oxblood grimoire page over a cinematic
  dusk flyover of Hage. Chapter select, character select (the character on a lit pedestal, stats, move list, roster swap), pause, settings.
- **Soundtrack:** original procedural music (menu, battle and boss themes) plus volume settings.
- **Settings:** graphics (Auto adapts render scale), difficulty, volumes, look sensitivity, invert, shake, damage numbers.
- **Phone remote (Phase 5):** `npm run remote`, scan the QR code, and play with your phone (stick, skills, tilt to look, rumble).
- **Balance:** Revchi now has 900 HP and takes 40% less damage while his chain pillars stand. Black Asta skills cost half instead of nothing.
- **CC0 asset pipeline** ready for Quaternius packs (the network was down this session).
- Clip: `recordings/demo-2026-12-06-18-42-17.webm` (full Chapter 1 clear, about 2 min). Menu stills: `docs/media/main-menu.jpg`, `docs/media/character-select.jpg`
- **Post:** "Black Clover fan game devlog #4: the grimoire opens. New title screen, character select, an original soundtrack, and you can
  now play with your phone as the controller. Free and open source: github.com/Ashelycole1/BLACK-CLOVER. Fan-made, non-commercial."

## Session 3 (2026-12-06): Anime village, painted faces, recorder
- **World art pass:** Hage is now a textured village. All textures are painted in code: timber-framed houses, tiled roofs, glowing windows,
  a stone church with a bell tower and spire, a well, lanterns, fences, wheat fields, wildflower grass, trees, a dusk sky with sun glow, clouds,
  and distant mountains. 32 draw calls, about 100k triangles, 56-60 fps on the Intel HD 520.
- **Characters:** painted anime faces (eyes with iris gradient, lashes and highlights; brows; mouths), curved hair clumps,
  cel shading with a rim light, hands, collars, lapels, boot cuffs, hooded robes with wavy hems.
- **VRoid / VRM support:** drop `public/models/asta.vrm` and the game animates it (docs/CHARACTER_MODELS.md).
- **Recorder:** F9 video, F8 screenshot, `?demo&god&record` hands-free trailer capture into `recordings/`.
- Clip: `recordings/demo-2026-12-06-*.webm`
- **Post:** "Black Clover fan game devlog #3: Hage village got a full art pass. Asta, Anti Magic, and Revchi's chains, all in the browser.
  Free and open source: github.com/Ashelycole1/BLACK-CLOVER. Fan-made, non-commercial."

## Session 2 (2026-12-06): Combat, enemies, boss, Codex
Asta's full Anti Magic kit (combo, slash, 4 skills, Black Asta), thugs and rogue mages, lock-on, the Revchi Salik boss,
the Chapter 1 flow with star rating, procedural skinned characters, and the Character Codex.

## Session 1 (2026-12-06): Research + engine
Wiki research scripts and digests, docs switched to a canon fan game, engine, loop, input, player, and camera (Phases 1-2).
