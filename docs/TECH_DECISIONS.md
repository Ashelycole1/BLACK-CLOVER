# Technical Decisions (ADRs)

Format: Decision, Why, Alternatives, Revisit when.

## ADR-001: three.js + Vite, plain JavaScript
- **Why:** runs on the T470s, instant iteration, matches the developer's JS/TS skills, easy sharing via link.
- **Alternatives:** Godot (new language), Unity (C#, heavy), Unreal (too heavy for hardware).
- **Revisit when:** content needs real-time lighting/PBR, or profiling shows the browser is the bottleneck.

## ADR-002: JavaScript now, TypeScript later (optional)
- **Why:** faster start. Use JSDoc `@typedef` on data shapes and `// @ts-check` in core files to get editor checks without a build step.
- **Revisit when:** more than one contributor, or bugs from wrong data shapes appear. Migrate file by file.

## ADR-003: Entity + component-lite architecture (not full ECS)
- **Why:** the slice has dozens of entities, not thousands. Entities with small components (Health, Mana, Mover, Hurtbox, AI)
  are easier to read and debug than archetype ECS.
- **Alternatives:** bitECS/miniplex (consider if enemy counts exceed ~200), inheritance trees (rejected: brittle).
- **Revisit when:** horde modes or large projectile counts need data-oriented layouts.

## ADR-004: Fixed timestep (60 Hz) with render interpolation
- **Why:** deterministic combat, stable physics at any fps, easier replay/testing.
- **Rule:** gameplay time uses `dt = 1/60`; rendering interpolates between the last two states.

## ADR-005: Custom simple collision, no physics engine at first
- **Why:** capsule vs. static AABB/cylinder + ground suffices for an arena; engines cost CPU/WASM load on 2 cores.
- **Alternatives:** Rapier (WASM, good), cannon-es.
- **Revisit when:** ragdolls, rolling props, vehicle physics, or complex terrain are required.

## ADR-006: Input action layer
- **Why:** keyboard, gamepad, and phone share gameplay code; rebinding and accessibility come free.
- **Rule:** gameplay never touches device APIs.

## ADR-007: Data-driven content
- **Why:** designers (you) tune without touching logic; enables tuning panel, difficulty multipliers, modding later.
- **Where:** `game/src/data/` (balance, spells, enemies, waves, dialogue) as plain JS/JSON.

## ADR-008: Event bus for cross-system notifications only
- **Why:** decouple HUD/audio/VFX from gameplay (`player:hit`, `spell:cast`, `enemy:died`). Not used for per-frame data.
- **Rule:** typed event names in one `events.js` registry; no string literals scattered.

## ADR-009: Save data in localStorage (settings + progress), versioned
- **Format:** `{ v: 1, settings: {...}, progress: {...} }` under keys `clover.settings.v1` / `clover.save.v1`.
- **Rule:** migrations by version; never crash on corrupt data (fallback to defaults).

## ADR-010: Phone remote is a separate project
- **Why:** reusable by any web game, independent release cycle, clear protocol boundary.
- **Revisit when:** latency is unacceptable over Wi-Fi (consider WebRTC data channels).

## ADR-011: Desktop packaging with Tauri (preferred) or Electron
- **Why:** Tauri binaries are small and use less RAM than Electron (matters on 8 GB). Falls back to Electron if WebView issues appear.

## ADR-012: Testing strategy
- **Why:** pure logic (damage, mana, cooldowns, AI transitions, input mapping) is unit-testable with Vitest; rendering is tested by profiling and manual checklists.
- See `QA_TESTING.md`.

## Engineering standards
- Small modules (< 300 lines), one responsibility. Prefer composition.
- ESLint + Prettier configured in Phase 1. Conventional commits (`feat:`, `fix:`, `perf:`, `docs:`).
- No magic numbers: named constants or data entries.
- Public API of each system documented at the top of the file in a short comment.
- Performance rule: measure before optimizing; record before/after in the PR/commit message.
