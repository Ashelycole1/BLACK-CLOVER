# Performance Budget (Lenovo T470s, Intel HD 520)

## Targets
| Metric | Budget |
|--------|--------|
| Resolution | 1280x720 internal, canvas scaled to window |
| Frame rate | 30 fps floor, 60 fps goal in empty arena |
| Pixel ratio | capped at 1 (`renderer.setPixelRatio(1)`) |
| Draw calls | < 150 |
| Triangles on screen | < 150k |
| Texture memory | < 150 MB total, textures <= 1024px (most 512px or less) |
| JS heap growth | no steady growth; no GC spikes in combat |
| Active particles | <= 300 |
| Dynamic lights | <= 2 (hemisphere + 1 directional). No point-light spam. |

## Rendering rules
- `MeshToonMaterial` or `MeshLambertMaterial`; avoid `MeshStandardMaterial`/PBR.
- Outlines via inverted-hull (back-face scaled mesh) on characters only, not world props.
- Antialiasing off by default (`antialias: false`); optional FXAA toggle in settings only.
- Shadows off by default. `high` quality may enable ONE directional shadow map <= 1024.
- Merge static props (`BufferGeometryUtils.mergeGeometries`) and use `InstancedMesh` for repeated props.
- Frustum culling on. Simple distance-based hiding for small props.
- Animations: skinned meshes with <= 25 bones, <= 5k tris per character.
- Spell VFX: pooled `Sprite`/`Points` with additive blending and small textures; custom `ShaderMaterial`
  only for simple effects (fresnel glow, scrolling noise).

## Allowed post-processing
None by default. At most one cheap full-screen pass (e.g. vignette in the same shader as composition) on `medium+`.

## Adaptive quality
`engine.js` measures average frame time over 2 s. If > 40 ms, drop one quality level (particle cap,
render scale 0.85 -> 0.75 -> 0.65). Never upscale automatically.

## Tooling
- F3 debug overlay: fps, frame ms, draw calls (`renderer.info`), triangles, textures, pooled object counts.
- Test on the T470s with the battery plugged in and the Windows power mode set to "Best performance".

## Disk
Keep total repo + node_modules < 1 GB. Models in `.glb` with Draco or meshopt if sizes grow.
