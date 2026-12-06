# Art Direction

## Style
Stylized low-poly with flat/toon shading and bold silhouettes: anime readability on integrated graphics.
Think clean shapes, saturated accents, soft gradients in the sky, no photorealism.

## Pillars
1. **Silhouette first.** Every character and enemy readable as a flat black shape.
2. **Color = information.** Attribute colors are reserved for magic and UI, not environment.
3. **Cheap but rich.** Detail comes from color, light, and VFX, not polygons or textures.

## Palette
| Use | Color | Hex (starting point) |
|-----|-------|----------------------|
| Fire | warm orange-red | #FF5A36 |
| Water | cyan-blue | #2FA4FF |
| Wind | mint green | #6EE7B7 |
| Earth / Mineral | amber-brown | #C98A3B |
| Lightning | electric yellow | #FFE14D |
| Dark | deep violet-black | #2A1840 |
| Ice / Chain | pale ice / steel | #BFE9FF / #8C96A6 |
| Anti Magic | black with ragged white-green edge | #0E0E12 / #E8FFE8 |
| Enemy telegraph | hot magenta | #FF2E93 |
| Environment | desaturated warm earth + dusk sky | pick a 6-color ramp per level |
Keep environment saturation 20-30% lower than magic so spells always pop.

## Shape language
- Asta: short, stocky, huge sword silhouette (sword reads bigger than him), headband, Black Bull robe. Black Asta = one black arm + single horn + ragged black wing shape.
- Yuno: tall, lean, Golden Dawn robe, flowing cloth for wind read.
- Magic Knight robes: squad colour + emblem shape we draw ourselves (simplified, not traced).
- Enemies: thugs are bulky and hunched; rogue mages are thin with hoods; bosses get one oversized readable prop (Revchi's chains, Heath's ice crown).
- Make our own low-poly interpretations of canon designs. Never trace official art.

## Characters
Current approach: **procedural skinned humanoids** (`game/src/characters/`). Each look in `data/characters/looks.js`
is derived from `research/CHARACTER_DESIGNS.md` (height, hair, eyes, outfit). One merged SkinnedMesh with vertex colours and an
18-bone rig, plus one outline hull: 2 draw calls per character, about 4-5k triangles. Faces have anime eyes (sclera, iris, pupil and highlight), brows,
nose and ears. Hair is generated per style. Check every change in the Character Codex (`codex.html`). Hand-made GLBs can replace these later.

- 3,000-5,000 tris, 20-25 bones, 1 material, one 512px texture or vertex colors.
- Toon ramp (3 bands), inverted-hull outline 0.02-0.03 units, outline color darker than base, not black.
- Animation set (slice, Asta): idle, walk/run, sprint, jump/fall/land, dodge, 3 heavy-sword attacks, Anti Magic slash,
  Bull Thrust, Black Hurricane spin, Black Meteorite leap/slam, hurt, death. Mages add 4 cast poses. Root motion off; code drives movement.

## Environment
- Modular kit (Hage first): stone church + orphanage, cottages, well, fences, wheat field tiles, ruined tower, trees (instanced), rocks, crates, barrels.
- One 1024px atlas shared by the kit where possible. Vertex-color gradients for fake AO.
- Lighting: hemisphere (sky/ground colors) + one warm directional. Fake bounce with tinted ground planes.
- Sky: gradient dome shader, no textures. Time-of-day = lerp between 3 presets.
- Fog: linear fog tinted to sky; hides draw distance cheaply.

## VFX
- Pooled quads/sprites, additive blending, 64-128px textures, flipbook where needed.
- Every spell has: cast flash, travel trail, impact burst, lingering ground decal (optional, capped).
- Telegraphs: ground decal in magenta, fill animation shows time to impact.
- Hit effects: white flash 2 frames, small spark burst, hit-stop (see combat doc).
- Keep VFX budget: <= 300 particles, <= 40 active sprites overdraw-wise on screen.

## UI look
- Clean, thick-outlined, slightly rounded panels. One display font (headings) + one readable sans (body).
- Skill slots show attribute color ring, icon, cooldown sweep and cost (mana for mages, gauge for Asta). The Asta gauge is a black bar with a green-white crackle edge.
- UI motif: a grimoire page (parchment panel with a clover corner mark we draw ourselves).
- HP red-orange, Mana cyan, Stamina green-yellow. Never rely on color alone (add icons/shape differences).
- Damage numbers: white normal, attribute color for spell damage, larger for crits/weak-point.

## Deliverables checklist per asset
Concept thumbnail -> blockout -> final low-poly -> UV/vertex color -> rig -> animations -> export .glb -> import test in game -> perf check.
