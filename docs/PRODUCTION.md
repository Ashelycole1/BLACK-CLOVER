# Production

## Roles (you wear all hats; know which one you are in)
Designer (what/why), Architect (how), Programmer (build), Artist (look), QA (break it), Producer (scope/time).

## Scope control
- **Vertical slice first:** 5 minutes of polished play beats 1 hour of rough play.
- MoSCoW per phase: Must / Should / Could / Won't. Only Musts block a phase.
- Cut list (drop in this order when late): boss phase 2, rebind UI, second enemy type, outlines, music stems.
- Rule: no new feature until the current phase's acceptance criteria pass.

## Milestones
| # | Milestone | Outcome |
|---|-----------|---------|
| M0 | Scaffold + docs | Done |
| M1 | Greybox | Phases 1-2: move, camera, dodge in a box arena |
| M2 | Combat core | Phases 3-4: Asta's Anti Magic kit, enemies, lock-on, waves |
| M3 | Remote | Phase 5: phone controller working |
| M4 | Vertical slice | Phase 6: art, audio, boss, menus, perf pass |
| M5 | Shareable demo | Phase 7: free, non-commercial web build + desktop build + trailer (fan game: no store sales) |

Timeboxing: work in 1-week sprints, 1 milestone per 3-5 sprints depending on your study load.
Plan around exams and CUUCSA/IEEE duties; protect at least 2 focused sessions per week.

## Git workflow
- `main` always builds. Feature branches `feat/<phase>-<topic>`. Squash merge. Tag each milestone (`v0.1.0`...).
- Commit small, descriptive messages. `docs/` updated in the same commit as behavior changes.
- Large binaries via Git LFS or kept out of the repo (CDN/release assets).

## Definition of Done (feature)
Works, tested (unit where logic), within perf budget, documented, no console errors, accessible option considered.

## Risk register
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| T470s can't hold 30 fps | Med | High | Quality presets, adaptive render scale, strict budgets, profile every phase |
| Scope creep | High | High | Vertical slice, cut list, phase gates |
| Asset production bottleneck | High | Med | Kenney/Quaternius placeholders, kit-based art, vertex colors |
| Animation quality | Med | Med | Reuse/retarget libraries, minimal set, strong VFX and hit-stop to sell impact |
| Phone remote latency/iOS quirks | Med | Med | Keyboard first, remote optional, test early (Phase 5), WebRTC fallback idea |
| Burnout / study conflict | Med | High | Small weekly goals, one playable build per week, rest weeks scheduled |
| IP issues (canon fan game) | Med | High | Never monetize, no ripped/traced assets, own dialogue, disclaimer on title screen, take down on request (see LEGAL_IP.md) |
| Browser differences | Low | Med | Test Chrome + Firefox + Edge; WebGL2 feature check at boot |

## Metrics to track (simple spreadsheet)
Build fps (avg/p95), draw calls, tris, load time, bundle size, bugs open/closed, playtest fun score, hours spent per phase.

## Release plan (M5)
Free itch.io page or GitHub Pages (web build + Windows zip), clearly labelled as a non-commercial fan game, 30-60 s trailer, 5 screenshots, devlog posts, feedback form.
Tie into your builder-in-public content: one devlog clip per milestone.
