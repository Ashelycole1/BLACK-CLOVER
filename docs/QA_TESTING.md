# QA and Testing

## Automated (Vitest, add in Phase 1)
Test pure logic only:
- Mana: spend, regen delay, backlash condition.
- Spell runner: cooldown gating, cast time, cost check.
- Damage formula: attribute multipliers, combo bonus bounds.
- Input mapping: deadzone, axis normalization, binding resolution, source merging.
- Enemy state machine transitions and token system.
- Save/migration: corrupt data, version bump.
Target: 70%+ coverage on `magic/`, `core/input/`, `enemies/ai`, `util/`.
CI (GitHub Actions): `npm ci`, lint, test, build on every push.

## Performance tests
- Scripted scenario: 6 enemies + continuous casting for 60 s; log average fps, p95 frame ms, heap growth, draw calls.
- Pass: avg >= 30 fps on the T470s, p95 frame < 40 ms, heap growth < 5% over 60 s.
- Re-run after every phase and any asset import.

## Manual checklists
**Per build**
- [ ] Starts without console errors or warnings
- [ ] Loading completes, audio unlocks on click
- [ ] Movement, jump, dodge, sprint feel right
- [ ] All 4 spells cast, mana/cooldown UI correct
- [ ] Lock-on acquire, switch, release; camera never clips
- [ ] Pause/resume preserves state
- [ ] Settings persist after reload
- [ ] Keyboard + phone remote work simultaneously
- [ ] No fps drops below 30 in the standard scenario

**Edge cases**
- Alt-tab and tab hidden during combat (loop pauses, no spiral of death)
- Window resize, fullscreen toggle
- Disconnect phone mid-fight (graceful fallback)
- Spam inputs (cast + dodge + attack same frame)
- Death during hit-stop, during cast, during dodge
- Kill the last enemy with a DoT/projectile in flight

## Playtesting
5 testers per milestone (friends from CUUCSA/IEEE/Akili Za Kesho work well). Observe silently, record:
where they get stuck, which tutorial prompt they ignore, which spell they never use, first death cause, would-they-replay.
Use a one-page form: clarity (1-5), fun (1-5), difficulty (1-5), one thing to change.

## Bug workflow
GitHub Issues with labels: `bug`, `perf`, `design`, `art`, `audio`. Severity: S1 crash/blocker, S2 major, S3 minor, S4 polish.
Fix S1/S2 before moving to the next phase.

## Device matrix
| Device | Role |
|--------|------|
| Lenovo T470s (HD 520) | Primary target, performance gate |
| Any dedicated-GPU laptop | Verify high quality preset |
| Android phone (Chrome) | Remote controller, vibration |
| iPhone (Safari) | Remote controller, motion permission flow |
