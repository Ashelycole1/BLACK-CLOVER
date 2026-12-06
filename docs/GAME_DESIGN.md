# Game Design (Black Clover fan game)

## Pitch
Third-person anime action. Play as **Asta**: no mana, just stamina, guts and Anti Magic swords. Cut through spells,
build the Anti Magic gauge, and go Black Asta. Later, unlock mages like **Yuno** who play a completely different,
mana-based game. Compact canon arenas, readable combat, lock-on camera.

## Pillars
1. **Two ways to fight.** Asta (anti-magic, melee, no mana) vs. mages (mana, spells, range). Each feels distinct.
2. **Readable and snappy.** Short wind-ups, clear telegraphs, hit-stop and screen shake on impact.
3. **Faithful in spirit, cheap to render.** Canon names, moves and story beats; low-poly toon look.

## Modes
- **Story**: canon chapters (see `STORY_BIBLE.md`). Slice = Chapter 1 *The Boy's Vow*.
- **Arena** (after the slice): wave survival in the Black Bull hideout courtyard with character select.
  Stars earned per run feed a **Star Awards** squad ranking stored in localStorage.

## Player characters
All tunables in `game/src/data/characters/*.js`. Shared: HP, Stamina, walk, sprint, jump, dodge-roll (i-frames), lock-on.

### Asta (slice): Anti Magic
- **No mana bar** (canon). Resources: **Stamina** (dodge, sprint, heavy swings) and **Anti Magic gauge** (0-100).
- Gauge fills from landing hits (+4), cutting spells (+12) and perfect dodges (+8). It drains slowly out of combat.
- **Swords** (swap with the page key, which replaces grimoire pages):
  - **Demon-Slayer Sword**: heavy, slow, wide arcs. Breaks magic shields and guards. 3-hit combo.
  - **Demon-Dweller Sword** (unlocked Ch 4): fast, thinner arcs, can fire a slash wave.
- **Skills** (four action slots, spend gauge rather than mana):
  | Slot | Skill (canon name) | Behavior | Cost |
  |------|--------------------|----------|------|
  | 1 | **Bull Thrust** | Lunge dash with the sword forward, pierces | 15 gauge |
  | 2 | **Demon-Dweller Sword: Black Slash** | Ranged anti-magic slash wave (Demon-Dweller only; Demon-Slayer version is a short shockwave) | 25 |
  | 3 | **Black Hurricane** | Spin AoE, cancels nearby spells | 30 |
  | 4 | **Black Meteorite** | Leap and smash; big AoE on landing | 35 |
- **Anti Magic slash** (right click): a timed swing that **destroys incoming spells** and refunds gauge. This is the core skill check.
- **Black Asta** (gauge full + both cast keys): 10 s mode. Faster moves, wider slashes, air-dash, skills cost 0, gauge drains.
- **Ki Sense** (unlocks late in Story): the perfect-dodge window widens and briefly slows time.

### Yuno (Arena, Phase 4+): Wind Magic
- **Mana** 120, regen 9/s. Spells use the shared pipeline: cost, cast time, cooldown.
  | Slot | Spell | Behavior |
  |------|-------|----------|
  | 1 | **Wind Blades Shower** | Fan of fast blades |
  | 2 | **Swift White Hawk** | Dash on a wind hawk, knockback |
  | 3 | **Towering Tornado** | Pulling AoE at the target |
  | 4 | **Gale White Bow** | Charged long-range shot |
- **Spirit of Zephyr** (later): Sylph mode with boosted spells.

### Later roster (backlog, canon spells from research)
Noelle (Sea Dragon's Roar, Sea Dragon's Nest, Valkyrie Dress), Magna (Exploding Fireball, Exploding Buckshot, Crazy Cyclone),
Luck (Thunder God's Boots, Thunderclap Crumbling Orb), Yami (Dark Cloaked Black Blade, Dark Cloaked Dimension Slash).

## Attributes (game rule, not canon)
Flat multipliers in `magic/attributes.js`: advantage 1.25, neutral 1.0, disadvantage 0.8.
Water > Fire > Wind/Plant/Ice > Water; Lightning > Water; Wind > Lightning.
**Anti Magic** ignores the table: it deletes spells and magic shields and deals bonus damage to shielded enemies.

## Enemies
- **Thug / bandit mage** (Grunt): chases, telegraphed melee.
- **Rogue caster**: keeps distance, fires slow spells (cuttable by the Anti Magic slash).
- **Magic beast** (Ch 2+): charges in a straight line, then stuns itself.
- **Bosses** (2 phases each): Revchi Salik (Chain Magic: chain lash, chain bind trap; phase 2 summons chain pillars),
  Heath Graice (Ice: ice spears, freezing floor), Mars (Mineral: crystal armor shield, crystal rain).
Enemy AI = small state machine: idle, chase, telegraph, attack, recover, stagger, dead.

## World
One arena per chapter, about 60x60 units, low-poly props, hemisphere light plus one directional light.
Slice arena: **Hage at dusk**, with the church and orphanage, a stone well, wheat fields and the ruined tower at the edge.
Day and night come from light colour grading only.

## UI
HUD: HP, Stamina and **gauge** (Asta) or **Mana** (mages), four skill slots with cooldown sweep and cost, lock-on reticle,
pooled damage numbers, and the chapter objective. Secre (Nero) pops up for one-time tips. Pause menu with settings and controls.

## Out of scope for the slice
Open world, online multiplayer, voice acting, 3D cutscenes, inventory, procedural levels, playable mages (Arena comes after the slice).
