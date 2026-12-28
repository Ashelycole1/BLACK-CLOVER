# Asset standards

## Look

- Bell curves everywhere: roofs, lamps, flowers, posts. Verdigris copper, warm limewash, bronze trim. Amber is reserved for resonance, lamps and quest hints; pale blue means danger.
- Two-tone shading, thin outlines on characters only. Detail comes from painted texture, not noise.
- Palette: `tools/blender/lib/palette.py`.

## Triangle budgets

| Asset | Budget |
|---|---|
| Hero | 18,000 |
| Named villager | 14,000 |
| Common enemy | 6,500 |
| House / landmark | 5,000 / 7,500 |
| Prop / foliage clump | 900 / 250 |

Outlines draw a character twice, so its on-screen cost is double.

## Files and axes

- One GLB per asset, metres, origin on the ground at the centre. Characters face +Z in Godot.
- Bones use Godot's humanoid names plus `LeftHandSocket` and `RightHandSocket`. Weapons have their origin at the grip and the haft along +Y.
- Clips are baked at 30 fps. End a name in `-loop` to make it loop.
- Material names decide which shared material Godot assigns, in `tools/godot/post_import.gd`: `Kit`, `Foliage`, `Terrain`, `Vista`, `Character_<name>`.

## Packed vertex data

| Channel | Meaning |
|---|---|
| Colour RGB | Tint, as plain sRGB numbers |
| Colour A | Wind strength, 0 at the root |
| UV | Detail texture position |
| UV2 x | Texture layer: 0 plain, 1 limewash, 2 shingle, 3 timber, 4 stone, 5 brick, 6 metal, 7 cloth, 8 leather, 9 hair, 10 reed, 11 cobble, 12 willow strand, 14 face, 15 glow |
| UV2 y | Baked ambient occlusion, 1 = open |

This lets a whole building use one material and one draw call.

## Rebuilding

Needs Python 3 with `bpy==5.3.1`, `numpy` and `pillow`.

```bash
python tools/blender/build_all.py
```

Add `textures`, `characters`, `kits` or `terrain` to rebuild one part. Afterwards re-import, then run the scene builder.
