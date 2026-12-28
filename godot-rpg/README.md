# The Quiet Bell

An original anime-styled 3D action RPG in Godot. This is the first playable region, **Tarnhollow**, with one complete quest.
It shares nothing with the fan game in the rest of this repository: no characters, names, places, story or assets.

![Ringing the great bell](docs/media/07_bell_rung.jpg)

## Play it on Windows

1. Download **Godot 4.8 stable, Standard, Windows x86_64** from <https://godotengine.org/download/windows/>. It is one zip with no installer.
2. Get this branch and open the Godot program you unzipped.
3. Choose **Import**, pick `godot-rpg/project.godot`, then **Import & Edit**. The first import takes a minute or two.
4. Press **F5**.

To make a standalone `.exe`: **Editor > Manage Export Templates > Download and Install**, then **Project > Export > Windows > Export Project**.
The result is about 107 MB, so it is not stored in git.

## Controls

| Action | Keyboard and mouse | Gamepad (Xbox names) |
|---|---|---|
| Move / look | WASD or arrows / mouse | Left stick / right stick |
| Attack (three-hit combo) | Left mouse or F | X |
| Toll, the resonance skill | Right mouse or Q | RB |
| Dodge | Shift | B |
| Jump | Space | A |
| Interact, continue talking | E | Y |
| Lock on | Tab or middle mouse | Right stick click |
| Pause, journal, settings | Esc or J | Start or Back |

Landing hits fills the bell gauge. Toll needs 40 of its 100. The game saves after conversations, pins, defeated Hushlings and the bell, and from the pause menu.

## If it runs slowly

Pause > Settings: lower **3D resolution** first, then turn off **Ink outlines**. Leave **Live shadows** off.

## Tests

```bash
godot --headless --path godot-rpg --import
```

```bash
godot --headless --path godot-rpg --fixed-fps 60 res://tests/run_tests.tscn
```

```bash
godot --headless --path godot-rpg --fixed-fps 60 res://tests/playthrough.tscn
```

The playthrough starts at the title screen and finishes the quest using input actions only. It includes one planned defeat and a save, quit and continue.

## More

[Architecture](docs/ARCHITECTURE.md) · [Asset standards](docs/ASSET_STANDARDS.md) · [Asset manifest and placeholders](docs/ASSET_MANIFEST.md) · [World roadmap](docs/WORLD_ROADMAP.md) · [Credits](CREDITS.md)

Built with Godot 4.8.stable.official.6b1d9928d and Blender 5.3.1 (the official `bpy` package).
