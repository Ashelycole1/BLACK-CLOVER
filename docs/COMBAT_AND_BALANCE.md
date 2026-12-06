# Combat and Balance

## Combat loop
Approach -> read enemy telegraph -> dodge or slash-cancel -> punish with combo or spell -> manage mana -> reposition.
The fun comes from reading telegraphs and spending mana wisely, not button mashing.

## Feel checklist (non-negotiable)
| Element | Target |
|---------|--------|
| Input latency | action to visible response <= 100 ms (<= 66 ms for dodge/attack) |
| Attack wind-up | 80-150 ms light, 200-300 ms heavy |
| Hit-stop | 50-80 ms on hit, 100-120 ms on heavy or kill |
| Screen shake | short (<= 150 ms), scaled by damage, disable-able |
| Dodge i-frames | 250-350 ms; recovery 150 ms |
| Input buffering | 120-150 ms window for next attack/dodge/cast |
| Coyote time | 100 ms on ledges |
| Enemy telegraph | >= 400 ms for damaging attacks (readable even at 30 fps) |
| Hit feedback | flash, knockback, sound, damage number, rumble on phone remote |

## Formulas (start simple, tune later)
```
damage = baseDamage * attributeMultiplier * (1 + comboBonus) * rand(0.95, 1.05)
attributeMultiplier: advantage 1.25, neutral 1.0, disadvantage 0.8
attributeMultiplier is ignored for Anti Magic (Asta); vs. magic shields Anti Magic deals x1.5
-- Mages (Yuno, later roster) --
manaRegen = baseRegen * (inCombat ? 0.5 : 1.0), starts after regenDelay (1.5 s since last cast)
backlash: casting with mana < cost -> spell fires at 50% power, caster takes 10% maxHP and staggers 0.4 s
-- Asta (no mana, canon) --
gauge += 4 per melee hit, +12 per spell cut by the Anti Magic slash, +8 per perfect dodge; max 100
gauge decays 3/s after 4 s without combat; skills spend gauge; skill with gauge < cost is refused (slot shake)
Black Asta: needs 100 gauge, lasts 10 s, x1.3 move speed, x1.4 slash width, skills cost 0
Anti Magic slash: active window 180 ms; destroys any enemy spell it touches
```

## Starting numbers (tune in data files, `game/src/data/balance.js`)
| Stat | Value |
|------|-------|
| Asta HP | 120 (canon: absurd physical toughness) |
| Asta Stamina | 100, dodge 25, sprint 12/s, heavy finisher 10, regen 30/s |
| Asta gauge | 0-100 (see formulas) |
| Demon-Slayer combo | 14 / 14 / 24 dmg, wind-up 140 / 140 / 260 ms |
| Demon-Dweller combo (Ch 4) | 9 / 9 / 9 / 15 dmg, wind-up 90 ms |
| Bull Thrust | 22 dmg, 8 m lunge, 15 gauge, 1.5 s cooldown |
| Black Slash | 18 dmg wave (Dweller) / 12 dmg 3 m shockwave (Slayer), 25 gauge, 2 s cooldown |
| Black Hurricane | 16 dmg x2 ticks, radius 3.5, cancels spells, 30 gauge, 4 s cooldown |
| Black Meteorite | 34 dmg, radius 4, 35 gauge, 6 s cooldown |
| Yuno Mana | 120, regen 9/s (delay 1.5 s) |
| Wind Blades Shower | 5 x 6 dmg, 18 mana, 1.2 s cooldown |
| Swift White Hawk | 12 dmg + knockback, 14 mana, 2.5 s cooldown |
| Towering Tornado | 8 dmg/s for 3 s + pull, 26 mana, 6 s cooldown |
| Gale White Bow | 20-40 dmg (charge 0-1 s), 20 mana, 2 s cooldown |
| Thug (Grunt) | 40 HP, 8 dmg, telegraph 0.5 s |
| Rogue caster | 28 HP, 10 dmg spell, fires every 2.5 s |
| Revchi Salik (Ch 1 boss) | 700 HP (was 420: died in ~13 s to skill spam in playtest), phase 2 at 50% (chain pillars), chain bind trap = 1.2 s root, chain shield absorbs 100 (Anti Magic breaks instantly) |
| Heath Graice (Ch 3 boss) | 520 HP, ice spear 14 dmg, freezing floor slows 40% |

## Difficulty
Three presets via multipliers only (never separate content): Story (enemy dmg x0.6, mana regen and gauge gain x1.4),
Normal (x1.0), Challenge (enemy dmg x1.4, mana regen and gauge gain x0.8, fewer checkpoints).

## Tuning workflow
1. All numbers live in data files, never in logic.
2. Dev-only tuning panel (lil-gui, F4) edits values live and exports JSON.
3. Log per-run stats: time to kill, damage taken, mana wasted, deaths. Review after each playtest.
4. Change one variable at a time. Record the change and the reason in `docs/balance-log.md`.

## Enemy AI rules
- State machine: idle -> chase -> telegraph -> attack -> recover -> (stagger) -> dead.
- Token system: only 2 enemies may attack at once; others circle. Prevents unfair swarms and keeps perf cost low.
- Casters keep 8-12 units distance and break line of sight after firing.
- Enemies never attack during player i-frames "on purpose" (no input reading); they commit to telegraphed attacks.
