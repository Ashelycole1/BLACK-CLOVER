extends Node
## Finds the most expensive view: walks points across the region and looks in eight directions at each.
## xvfb-run -a godot --path . --rendering-method gl_compatibility --fixed-fps 60 res://tools/godot/measure.tscn

## Pass "a" or "b" to measure half the points, so two copies can run side by side.
const POINTS := [[-31, 7], [-21, 7], [-12, 5.5], [-4, 3], [0, 0], [6, -1.4], [-2, -7], [-4, -14], [-4, -18.9], [-12.6, -26], [13, 1.2], [22, -6.4], [15.6, 9.7], [20.3, 12.2], [30, 18.5], [39, 28], [46, 33], [-10, 22], [4, 30], [40, -10]]


func _ready() -> void:
	SaveGame.path = "user://capture_save.json"
	Game.reset()
	Mood.set_hush(0.0)
	QuestLog.start(&"quiet_bell")   # enemies present, so this is the busy case
	RenderingServer.render_loop_enabled = false
	var root := (load("res://world/game_root.tscn") as PackedScene).instantiate() as GameRoot
	add_child(root)
	await Events.player_spawned
	await get_tree().create_timer(1.0).timeout
	root.player.process_mode = Node.PROCESS_MODE_DISABLED
	var vp := get_viewport().get_viewport_rid()
	var worst := {"draw": [0], "tris": [0]}
	var sum := Vector2.ZERO
	var n := 0
	var part := OS.get_cmdline_user_args()
	for index in POINTS.size():
		if not part.is_empty() and (index % 2 == 0) != (part[0] == "a"):
			continue
		var p: Array = POINTS[index]
		var q := PhysicsRayQueryParameters3D.create(Vector3(p[0], 5.0, p[1]), Vector3(p[0], -5, p[1]), 1)
		var hit := root.get_world_3d().direct_space_state.intersect_ray(q)
		root.player.global_position = hit.get("position", Vector3(p[0], 2, p[1]))
		root.camera.snap()
		for i in 8:
			root.camera.yaw = TAU * i / 8
			await get_tree().process_frame
			await get_tree().physics_frame
			RenderingServer.render_loop_enabled = true
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			var draw := RenderingServer.viewport_get_render_info(vp, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME)
			var tris := RenderingServer.viewport_get_render_info(vp, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME)
			RenderingServer.render_loop_enabled = false
			sum += Vector2(draw, tris)
			n += 1
			if draw > worst.draw[0]:
				worst.draw = [draw, p, i * 45]
			if tris > worst.tris[0]:
				worst.tris = [tris, p, i * 45]
	print("[cost] %d views  mean draw %.0f tris %.0f  worst draw %s  worst tris %s" % [n, sum.x / n, sum.y / n, worst.draw, worst.tris])
	print("[cost] total frame draw calls incl. interface: %d" % RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	get_tree().quit()
