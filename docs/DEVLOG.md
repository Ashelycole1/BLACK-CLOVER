# Devlog

One entry per build session. Clips live in `recordings/` (local, git-ignored); upload them with the post text below.

## Open world pass (2026-12-28)
- **One connected map (600 x 600 m):** the village, a walled capital (entrance exam) and a frozen settlement (first mission), joined by roads,
  a river, forest, 4 camps, 3 shrines (fast travel), 3 ruins and 12 lost pages. Menu: Open world, or `?explore`.
- **Missions** load only their own region; `?chapter=ch2&go` starts one directly.
- **Rivenward**, our own greatsword design, replaces the old sword in the hero's hands. The older Forma model file is kept.
- **Effects** rebuilt as pooled shaders; elemental spells each have their own body and tail.
- **Screens:** mission briefing, results facts, travel map, compass. **Music:** exploring theme added, boss theme levelled.
- **Cost:** far bodies, character culling and distance-hidden forest keep views near the 150k triangle budget.

## Session 8 (2026-12-07): Out of the village. Chapter 3, First Mission
- **New region:** Sosshi at night. A moonlit sky, snowfall, Heath Graice's glowing ice crystals and frozen ground, slate-roofed houses, a chapel.
- **New boss:** Heath Graice (Ice Magic, from the research): ice lance, frost fields that slow you, ice spear volleys, ice armour, ice pillars in phase 2.
- **Allies:** Magna (Exploding Fireball) and Noelle (Sea Dragon's Waterball) fight beside Asta, as in canon.
- **World map:** a parchment Clover Kingdom map. "Continue the journey" animates the route from Hage to Sosshi.
- **Engine:** chapters and arenas are now data (`data/chapters.js`, `data/arenas/`), so new chapters are mostly content.
- **Fixes:** the autopilot no longer idles when enemies are far away; snowflakes near the camera stay small; the dev server uses a strict port,
  since stale servers on 5174/5175 were serving old code; PLAY.bat reuses a running game; research lookups no longer overwrite the design files.
- **Deployment:** the GitHub build and tests pass. Publishing only needs Pages switched on (Settings > Pages > Source: GitHub Actions).
- Clip: `recordings/demo-2026-12-07-06-33-26.webm` (Chapter 3 intro, waves, start of the Heath fight). Stills: `docs/media/sosshi-squad.jpg`,
  `sosshi-battle.jpg`, `heath-boss.jpg`
- **Post:** "Black Clover fan game devlog #8: Asta leaves Hage. First mission at Sosshi with Magna and Noelle fighting beside him, against Heath
  Graice's ice magic under a full moon. Open source: github.com/Ashelycole1/BLACK-CLOVER. Fan-made, non-commercial."

## Session 7 (2026-12-07): The whole world moves
- **Wind:** grass, wheat, tree crowns and imported trees sway (GPU vertex shader, near-zero CPU cost).
- **Ambient life:** fireflies at dusk, falling leaves, chimney smoke, a flock of birds circling, flickering lanterns and windows, shimmering well water, drifting clouds.
- **Windmill:** our own Forma windmill (tower and sails as separate models) with turning sails on the hills.
- **Characters blink** every few seconds (closed-eyes face frame, texture swap only).
- **Controls screen (Phase 6):** rebind any action to a key or mouse button, with a reset to defaults.
- **Web release (Phase 7):** a GitHub Actions workflow builds, tests and publishes the game to GitHub Pages.
- **Performance:** characters are about 30% lighter and distant villagers skip the outline pass: 51-60 fps and 126-141k triangles in combat.
- Clip: `recordings/demo-2026-12-07-05-59-47.webm` (full Chapter 1, about 3.5 min). Still: `docs/media/living-village.jpg`
- **Post:** "Black Clover fan game devlog #7: everything moves. Wind in the wheat, smoke from the chimneys, birds over Hage,
  a windmill turning on the hill, and characters that blink. Open source: github.com/Ashelycole1/BLACK-CLOVER. Fan-made, non-commercial."

## Session 6 (2026-12-07): A living Hage, anime VFX, boss intro, Arena, Forma props
- **Fixed the launch problems:** the project sits two folders deep (`clover-arena/clover-arena`), so running from the outer folders failed.
  Added `PLAY.bat` / `REMOTE.bat` (double-click: install, build, open the browser). The remote now also answers on `https://localhost:8443`,
  builds the game itself, and explains the certificate warning.
- **Boss fixes:** the REC badge no longer covers the boss bar, Revchi's body no longer sinks halfway into the ground, and lock-on frames him fully.
- **Boss intro cinematic:** a low camera sweep plus an anime title card ("Revchi Salik, Chain Magic, former Purple Orca").
- **Anime VFX:** layered slash arcs, star sparks, grimoire magic circles on enemy spells, a real chain whip for Revchi's lash, the Black Asta
  flame aura, dust, speed lines and impact flashes.
- **People:** Sister Lily, Yuno, orphans and farmers. Kids play tag around the well, everyone shelters and cowers in fights, then cheers.
- **Arena mode:** endless escalating waves, Revchi every 5th wave, score and personal best.
- **Forma props** (github.com/wrong-nebula/forma, used as an external tool): a real Demon-Slayer Sword, Asta's floating five-leaf grimoire,
  and chained stone pillars.
- **Performance:** fixed spikes down to 1 fps (shader recompiles from the effects, first-spawn template builds, VP9 recording).
  55-60 fps when playing; 20-50 fps while the recorder encodes.
- Clip: `recordings/demo-2026-12-07-05-36-58.webm`. Still: `docs/media/boss-intro.jpg`
- **Post:** "Black Clover fan game devlog #6: Hage is alive. Villagers flee and cheer, Asta's grimoire floats beside him, Revchi gets a proper
  boss intro, and there's a new endless Arena mode. Open source: github.com/Ashelycole1/BLACK-CLOVER. Fan-made, non-commercial."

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
