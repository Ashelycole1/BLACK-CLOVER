extends Node
## Takes in-game pictures and logs render cost. Needs a display (or xvfb-run).
## godot --path . --rendering-method gl_compatibility --fixed-fps 60 res://tools/godot/capture.tscn -- <out dir> [shot names]

## name: [player x, z, player yaw deg, camera yaw deg, pitch, hushed, clip]
const SHOTS := {
	"arrival": [-18.5, 6.8, 90, -90, -0.10, true, ""],
	"square": [-4.0, 4.5, 60, -60, -0.12, false, ""],
	"square_hush": [-4.0, 4.5, 60, -60, -0.12, true, ""],
	"foundry": [6.5, -0.5, 130, -40, -0.12, false, ""],
	"tower": [-5.5, -8.5, 180, 8, 0.10, false, ""],
	"bridge": [14.5, 10.0, 65, -120, -0.12, false, ""],
	"stones": [32.0, 21.5, 45, -135, -0.12, true, ""],
	"lake": [-23.0, 7.0, 270, 60, -0.10, false, ""],
	"hero_front": [-2.0, 3.0, 40, 30, -0.06, false, "close"],
	"hero_side": [-2.0, 3.0, 40, 120, -0.06, false, "close"],
	"bram": [8.0, -0.9, 150, -10, -0.05, false, "close"],
}

var out := "user://shots"
var root: GameRoot


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		out = args[0]
	DirAccess.make_dir_recursive_absolute(out)
	SaveGame.path = "user://capture_save.json"
	Game.reset()
	Mood.set_hush(1.0)
	QuestLog.start(&"quiet_bell")
	# Software rendering is slow, so only the frames around each picture are drawn.
	# Needs --fixed-fps. Remove this if the game ever gets GPU particles.
	RenderingServer.render_loop_enabled = false
	root = (load("res://world/game_root.tscn") as PackedScene).instantiate() as GameRoot
	add_child(root)
	await Events.player_spawned
	await get_tree().create_timer(4.5).timeout
	(root.get_node("HUD") as CanvasLayer).visible = "hud" in args
	for shot: String in SHOTS:
		if args.size() < 2 or shot in args or args == PackedStringArray([out, "hud"]):
			await _shoot(shot)
	SaveGame.erase()
	get_tree().quit()


func _ground(x: float, z: float) -> Vector3:
	var q := PhysicsRayQueryParameters3D.create(Vector3(x, 4.5, z), Vector3(x, -5, z), 1)
	var hit := root.get_world_3d().direct_space_state.intersect_ray(q)
	return hit.get("position", Vector3(x, 2, z))


func _shoot(shot: String) -> void:
	var s: Array = SHOTS[shot]
	Mood.set_hush(1.0 if s[5] else 0.0)
	var p := root.player
	await get_tree().physics_frame
	p.global_position = _ground(s[0], s[1]) + Vector3.UP * 0.05
	p.velocity = Vector3.ZERO
	p.model.rotation.y = deg_to_rad(s[2])
	var cam := root.camera
	cam.snap()
	cam.yaw = deg_to_rad(s[3])
	cam.pitch = s[4]
	cam.arm.spring_length = 2.1 if s[6] == "close" else cam.distance
	for i in 45:
		await get_tree().process_frame
	RenderingServer.render_loop_enabled = true
	for i in 5:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	RenderingServer.render_loop_enabled = false
	var img := get_viewport().get_texture().get_image()
	img.save_png("%s/%s.png" % [out, shot])
	var vp := get_viewport().get_viewport_rid()
	print("[shot] %s draw=%d tris=%d objects=%d" % [shot,
		RenderingServer.viewport_get_render_info(vp, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME),
		RenderingServer.viewport_get_render_info(vp, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME),
		RenderingServer.viewport_get_render_info(vp, RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE, RenderingServer.VIEWPORT_RENDER_INFO_OBJECTS_IN_FRAME)])
