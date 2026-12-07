# Team review: rating the build like a studio would (2026-12-07)

Each discipline rates the current build 1-10 against what a small professional team ships for a vertical slice, names the gap, and
commits to the next fix. Evidence comes from the recorded sessions (`recordings/`), the frame grabs in `docs/media/`, the F3 overlay
and the unit tests, not from intentions.

| Discipline | Score | What is good | Biggest gap | Next action |
|------------|:----:|--------------|-------------|-------------|
| **Game design** | 7 | Clear loop (read telegraph, dodge/slash, punish, spend gauge); Anti Magic slash as a skill check; boss pillars give a strategy; Arena for replay | Chapter 2 and 4/5 missing; little difficulty shaping inside waves; no upgrades/progression between chapters | Build Chapter 2 (Entrance Exam) as a varied-objective chapter; add Star-rank unlocks (grimoire pages) |
| **Combat feel ("juice")** | 7 | Hit-stop, shake, sparks, slash arcs, dust, speed lines, damage numbers, synthesized SFX | Enemy hit reactions are small (flinch pose only); no camera punch-in on finishers; projectiles lack impact decals | Stronger knockback arcs and a brief camera zoom on the 3rd combo hit and on kills |
| **Programming** | 8 | Fixed-step loop, action layer, pooled systems, data-driven chapters/arenas/enemies, 36 unit tests, CI | `main.js` is about 450 lines and doing orchestration plus wiring; boss engine still named after Revchi | Split `main.js` into `game/session.js` (state machine) + `game/wiring.js` (events); rename boss engine |
| **Art (3D)** | 5 | Cohesive cel-shaded world, painted textures, Kenney + Forma props, animated world | Characters are code-built and read as stylised mannequins, not the anime; no hand-authored animation clips | VRoid models for the main cast (the pipeline is ready); add hand-tuned key poses for the signature moves |
| **Art (UI)** | 8 | Distinct grimoire language, loading screen, codex, world map, accessible focus states | HUD still generic bars; the skill slots use letters instead of drawn icons | Draw SVG skill icons (thrust, slash wave, hurricane, meteor) and a grimoire-styled HUD frame |
| **Audio** | 6 | Original procedural music with 3 themes; SFX for every action | Music is chiptune-ish; no layered dynamic mix; no voice | Richer instrument synthesis (strings pad, taiko-style drums), intensity layers tied to enemy count |
| **Performance** | 7 | 51-60 fps on HD 520 in play; budgets tracked; adaptive quality | Intermittent stalls seen in the automated browser (not reproduced in game code, which measured at about 5 ms/frame) | Add an in-game frame-time graph (F3) so players can report stalls with numbers |
| **QA** | 7 | Unit tests on logic, end-to-end autopilot playthroughs, recorded evidence | No automated visual regression; autopilot can't verify feel | Golden screenshots of menu/codex/arenas in CI |
| **Production** | 8 | Small commits, devlog per session, recordings for marketing, docs current | Deployment blocked on a one-time Pages setting | Repo owner enables Pages (Settings > Pages > Source: GitHub Actions) |
| **Accessibility** | 7 | Rebindable controls, reduced motion respected, shake/flash toggles, captions-only story, 44 px targets | No colour-blind check of telegraphs (magenta only); no subtitle size option | Add a telegraph shape pattern plus a text-size setting |

**Overall: 7.0 / 10.** A strong, shippable vertical slice for a fan project. Its weakest link is character art fidelity, which code alone
can't close (see `docs/CHARACTER_MODELS.md`).

## Things we will not do
- **Use music or clips from the anime.** That's copyrighted: it would get the repo and the channel's videos taken down, and it breaks `docs/LEGAL_IP.md`.
  The soundtrack stays original, written to *feel* like a shonen score.
- **"Watch" the anime by downloading episodes.** That's piracy, and a script can't learn style from video anyway. Design facts come from the research scripts
  (text), and our own recordings are reviewed frame by frame (`game/review.html?clip=<file>.webm`, saves frames to `recordings/review/`).
