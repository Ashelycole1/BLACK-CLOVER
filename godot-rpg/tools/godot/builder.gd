extends Node
## Regenerates scenes. Run: godot --path . res://tools/godot/builder.tscn -- characters region ui
## "region" needs a real display (or xvfb-run): Godot's headless renderer throws MultiMesh data away on save.
## Hand edits to generated scenes are overwritten, so change the generator or stop using it for that scene.

const STEPS := {"characters": "build_characters", "region": "build_tarnhollow", "ui": "build_ui"}


func _ready() -> void:
	var wanted := OS.get_cmdline_user_args()
	if DisplayServer.get_name() == "headless" and (wanted.is_empty() or "region" in wanted):
		push_error("Build the region without --headless, otherwise every MultiMesh is saved empty.")
		get_tree().quit(1)
		return
	for step: String in STEPS:
		if wanted.is_empty() or step in wanted:
			(load("res://tools/godot/%s.gd" % STEPS[step]) as GDScript).new().run()
	get_tree().quit()
