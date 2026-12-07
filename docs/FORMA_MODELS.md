# Building props with Forma

[Forma](https://github.com/wrong-nebula/forma) is a pure-Rust headless 3D modeling engine with a compact declarative language.
We use it to **author our own props** as code (reviewable, diffable, rebuildable) and export GLBs for the game.

## Licence boundary
Forma is **GPL-3.0**. We run it as an **external build tool** via `npx forma-3d@0.4.5` and never vendor or bundle its code
or WASM into the game, so the game's own licence is unaffected. The `.forma` scripts and exported models are our own work.

## Models
| Script | Output | Faces | Used for |
|--------|--------|-------|----------|
| `tools/forma/demon_slayer.forma` | `game/public/assets/forma/demon_slayer.glb` | ~1.8k | Asta's Demon-Slayer Sword |
| `tools/forma/grimoire.forma` | `.../grimoire.glb` | ~650 | Asta's floating five-leaf grimoire |
| `tools/forma/chain_pillar.forma` | `.../chain_pillar.glb` | ~2.7k | Revchi's phase-2 chain pillars |

Preview renders (4 views) are in `tools/forma/previews/`.

## Workflow
1. Edit or add `tools/forma/<name>.forma`. Forma is Z-up and in metres; the exported GLB is Y-up. Keep weapons with the grip
   at the origin and the blade along +Z, so they match the game's hand attachment.
2. Run `node tools/build-forma-models.mjs [name]` to rebuild the GLBs and previews. Check the preview PNG and the face count.
3. Load it in code with `loadProp('<name>')` (`game/src/characters/propModels.js`), which caches it and converts it to cel shading.
   Always keep a procedural fallback.

Budget: hand-held props under about 2k faces, set pieces under about 3k (Intel HD 520).
Run `npx -y forma-3d spec` for the language reference.
