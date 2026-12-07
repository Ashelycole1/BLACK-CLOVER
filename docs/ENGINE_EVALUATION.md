# Engine evaluation (2026-12-07)

Question asked: *what is the best game engine I can access that matches this PC?*
Target hardware: Lenovo T470s, Intel Core i5-6300U (2 cores / 4 threads), **Intel HD 520** (integrated, about 2015, DX12 FL 12_1, OpenGL 4.6,
Vulkan 1.x via older drivers), 8 GB RAM, 256 GB SSD. The game is already about 9,000 lines of working three.js code with tests, CI and a release pipeline.

## Candidates

| Engine | Fit for HD 520 | Licence / cost | Web build | Effort to switch | Verdict |
|--------|----------------|----------------|-----------|------------------|---------|
| **three.js + Vite (current)** | Excellent: 55-60 fps measured on this PC, about 100 draw calls | MIT, free | Native (it *is* the web) | None | **Keep** |
| Godot 4.x (Compatibility renderer) | Good: the GL Compatibility renderer targets old iGPUs; Forward+ is too heavy for HD 520 | MIT, free | Yes (WebGL 2, about 30-40 MB download) | Full rewrite in GDScript or C#; art and animation pipelines rebuilt | Best *alternative*; not worth a rewrite now |
| Unity 6 (URP) | Fair: URP runs, but the editor itself is heavy on 8 GB / 2 cores | Free tier (Personal); runtime fee policy changes are a risk | Yes (WebGL, large builds) | Full rewrite in C# | No: heavy editor, licence volatility |
| Unreal Engine 5 | Poor: the editor needs a dedicated GPU and 16 GB+ | Free with royalties | No practical web export | Full rewrite in C++/Blueprints | No: hardware can't run the editor |
| Babylon.js | Excellent (same tier as three.js) | Apache-2.0 | Native | Partial rewrite (scene, materials, loaders) | No gain over three.js for us |
| PlayCanvas | Excellent | MIT engine, cloud editor | Native | Partial rewrite, editor-centric workflow | No gain; cloud editor dependency |

## Decision
**Stay on three.js.** It is the best match for this PC (measured, not estimated), it ships to a link anyone can open (YouTube/TikTok promo), costs
nothing, and the project already has tests, CI, a recorder, VRM support and a phone remote built around it. A switch would cost months and buy
nothing the HD 520 can actually display.

**When to revisit:** if the project needs large open worlds with streaming, a visual level editor for non-programmers, or console/mobile store
builds, **Godot 4 (Compatibility renderer)** is the move. It is free, MIT, light enough for this laptop's editor, and exports to web, desktop and Android.
Prototype one chapter there before committing.

## Using engine-class tools without switching
- **Blender (free)** and **Forma** (in use, `docs/FORMA_MODELS.md`) for models; **VRoid Studio** for anime characters (`docs/CHARACTER_MODELS.md`).
- **gltf-transform** (`npx @gltf-transform/cli optimize`) to compress GLBs (meshopt, texture resize) before shipping.
- **Tauri** (Phase 7 option) for a lightweight desktop `.exe` around the web build.
