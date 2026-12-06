# Asset Pipeline

## Tools
Blender (modeling/rigging/animation, free), glTF (.glb) as the only 3D format, Krita/GIMP for textures,
Audacity/Reaper-free tools for audio, `gltf-transform` CLI for optimization.

## Naming and folders
```
assets/
  models/characters/hero.glb          snake_case, singular
  models/props/crate_a.glb
  models/env/dock_plank.glb
  textures/ui/icon_fire.png
  audio/sfx/slash_01.ogg
  audio/music/combat_loop.ogg
  CREDITS.md
```
Prefix variants with `_a`, `_b`, `_01`. No spaces, no uppercase.

## Budgets (per asset)
| Type | Tris | Texture | Notes |
|------|------|---------|-------|
| Hero | <= 5k | 512 px | <= 25 bones |
| Enemy | <= 3k | 512 px | <= 20 bones |
| Boss | <= 8k | 1024 px | <= 30 bones |
| Prop | <= 500 | atlas | merge or instance |
| Building | <= 1.5k | atlas | |

## Export checklist
- Apply transforms; scale 1 unit = 1 meter; forward = -Z, up = +Y (glTF standard).
- One material per mesh where possible; no unused UV sets, vertex groups limited to 4 influences per vertex.
- Animations named: `idle`, `run`, `attack1`..., `cast_fire`, etc. Loop flags set in code data, not in the file.
- Run `gltf-transform optimize` (meshopt or draco, texture resize/WebP/KTX2 later).
- Verify in game with F3 overlay; compare draw calls/tris before and after.

## Sourcing (cheap and legal)
- CC0: Kenney.nl, Quaternius, OpenGameArt (check each item), Freesound (filter CC0).
- Animation: retarget free libraries, and check current terms of any service before use (e.g. Mixamo) and record in CREDITS.md.
- AI-generated assets: check licence and consistency of style; treat as placeholder until verified.
- Never use ripped assets from Black Clover, other anime, or games.

## Pipeline automation (Phase 6+)
`npm run assets` script: optimize all `.glb`, generate a manifest (`game/public/assets.json`) with sizes, so the loader and loading bar know totals.
