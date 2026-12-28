# Architecture

| Folder | Holds |
|---|---|
| `autoload/` | Events (signal bus), Settings, Mood, Sfx, QuestLog, SaveGame, Game |
| `core/` | Rules that know nothing about a particular character: combat, quest, dialogue, save, world loading, state machine, input table |
| `characters/` | Player, NPCs, enemies. Each is one scene plus small state scripts |
| `world/` | `game_root.tscn` (a play session), props, building kit, `regions/<id>/` |
| `ui/` | One scene and script per panel, one shared theme |
| `data/` | Everything designers tune: attacks, dodge, enemies, quests, dialogue, regions |
| `tools/` | Blender, audio and scene generators, capture and measuring tools. Not exported |
| `tests/` | Unit tests and the full playthrough. Not in the Windows export |

## How a play session fits together

`game_root.tscn` holds the player, camera and interface. `RegionLoader` loads the region named in `data/regions/<id>.tres` on a background thread and places it under `World`. `GameRoot.travel(id, marker)` swaps regions.

Systems do not call each other. They announce facts through `Events` (`item_collected`, `enemy_defeated`, `object_used`, `talked_to`), and QuestLog, HUD and saving listen.

## Combat

- `StateMachine` runs one `State` node at a time. Player: Move, Air, Dodge, Attack, Skill, Hit, Dead, Busy. Enemy: Idle, Chase, Attack, Stagger, Dead.
- `AttackData` holds the hit window, damage, reach and cancel time. `MeleeAttack` sweeps a sphere only while the window is open, and strikes each target once per swing.
- `Health.invulnerable` is the single gate for damage. Dodge opens it from 0.03 s to 0.32 s.
- Only one Hushling may attack at a time. Every attack gives at least 0.76 s of warning.
- Keep `AttackData.duration` equal to the clip length. `tests/unit/test_content.gd` checks this.

## The hush

`Mood.hush` runs from 1 (silenced) to 0 (awake). Shaders read it as a global uniform, and `RegionAtmosphere` blends sun, sky, fog and wind. Ringing the bell sends out `toll_radius`; colour returns behind it.

## Saving

One slot at `user://save.json`, written to a temporary file first with a backup kept. `SaveCodec.VERSION` is 2. To change the format, raise it and add a case to `_upgrade`. Quest steps are stored by id, so new steps can be inserted safely.

## Generated scenes

`tools/godot/builder.tscn` writes the character, region and interface scenes from code. They are ordinary scenes you can edit, **but running the builder again overwrites those edits**. Once you start editing a scene by hand, stop generating it.

```bash
godot --path godot-rpg res://tools/godot/builder.tscn -- region
```

Do not add `--headless` for the region: Godot's headless renderer saves MultiMeshes empty. The builder refuses, and a unit test checks for it.

## Render cost

Measured by `tools/godot/measure.tscn` at 1280x720: 160 views, 20 places in 8 directions, with the Hushlings present and live shadows off.

| | Mean | Worst | Budget |
|---|---|---|---|
| 3D draw calls | 43 | 73 | 150 |
| Triangles | 89,000 | 136,814 | 150,000 |

Frame rate has **not** been measured on the target laptop. These runs used software rendering, which says nothing about real speed.
