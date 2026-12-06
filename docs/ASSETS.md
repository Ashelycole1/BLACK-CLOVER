# Importing free 3D assets into the Clover Kingdom

The village is built procedurally, and imported **CC0** models add extra dressing (trees, rocks, flowers, barrels, carts,
market stalls, lanterns). CC0 means public domain: free to use, modify and redistribute, including in this public repo.

## Recommended packs (all CC0, by Quaternius)
| Pack | Page | Use |
|------|------|-----|
| Medieval Village MegaKit | https://quaternius.com/packs/medievalvillagemegakit.html | stalls, carts, barrels, lanterns, extra houses |
| Stylized Nature MegaKit | https://quaternius.com/packs/stylizednaturemegakit.html | 40 trees, flowers, rocks, bushes (Ghibli-like) |
| Modular Character Outfits: Fantasy | https://quaternius.com/packs/modularcharacteroutfitsfantasy.html | villager and Magic Knight NPC bodies |

Downloads are on Quaternius's itch.io pages. Choose the **glTF** format.

## Steps
1. Unzip the glTF folder of a pack into `game/public/assets/<pack-name>/`.
2. Run `node tools/build-asset-manifest.mjs`. It writes `game/public/assets/manifest.json` and prints how many trees, rocks and so on it found.
3. Run `npm run dev`. `world/assetDresser.js` places the models around Hage (trees and rocks on the edges, flowers in the meadows,
   props in the village), converts their materials to cel shading, and adds colliders. Without a manifest, nothing changes.
4. Add the pack to `assets/CREDITS.md` (CC0 needs no credit, but we credit creators anyway).

## Budget (Intel HD 520)
`PLAN` in `assetDresser.js` caps the counts (about 80 models). Check the F3 overlay: stay under 150 draw calls and 150k triangles.
If a pack is heavy, lower the counts or delete unused files before building the manifest.

## Not allowed
Ripped models from the anime or official games, anything without a clear licence, or "free" models whose licence forbids redistribution
(those may only stay local and git-ignored, like VRoid Hub models; see `docs/CHARACTER_MODELS.md`).
