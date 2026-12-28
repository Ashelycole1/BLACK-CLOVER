extends Node
## Stages both Hushling attacks beside Maren for a close look. Same options as capture.gd.

var root: GameRoot


func _ready() -> void:
	var out := OS.get_cmdline_user_args()[0]
	SaveGame.path = "user://capture_save.json"
	Game.reset()
	Mood.set_hush(1.0)
	QuestLog.start(&"quiet_bell")
	RenderingServer.render_loop_enabled = false   # needs --fixed-fps, see capture.gd
	root = (load("res://world/game_root.tscn") as PackedScene).instantiate() as GameRoot
	add_child(root)
	await Events.player_spawned
	await get_tree().create_timer(4.0).timeout
	(root.get_node("HUD") as CanvasLayer).hide()
	var p := root.player
	var foes := get_tree().get_nodes_in_group(&"enemy")
	var foe := foes[0] as Enemy
	(foes[1] as Node).queue_free()
	(foes[2] as Node).queue_free()
	p.health.maximum = 9999
	p.health.restore()
	for pair: Array in [["rake", 0, 0.70], ["rake_hit", 0, 0.84], ["slam", 1, 0.85], ["slam_hit", 1, 1.12], ["foe", -1, 0.4], ["combo1", 2, 0.27], ["combo2", 3, 0.27], ["combo3", 4, 0.5], ["toll", 5, 0.55], ["dodge", 6, 0.2], ["foe_death", 7, 0.9]]:
		p.global_position = Vector3(38, 2.65, 27)
		foe.global_position = Vector3(39.6, 2.65, 28.6)
		p.model.rotation.y = PI / 4
		foe.model.rotation.y = -PI * 0.75
		foe.home = foe.global_position
		foe.health.restore()
		p.machine.change(&"move")
		foe.machine.change(&"stagger", {"info": HitInfo.new()})
		root.camera.yaw = deg_to_rad(-20)
		root.camera.pitch = -0.12
		var kind: int = pair[1]
		if kind in [0, 1]:
			foe.machine.change(&"attack", {"attack": foe.data.attacks[kind]})
		elif kind in [2, 3, 4]:
			p.combo_step = kind - 2
			p.machine.change(&"attack")
		elif kind == 5:
			p.machine.change(&"skill")
		elif kind == 6:
			p.machine.change(&"dodge")
		elif kind == 7:
			foe.health.take_hit(HitInfo.new(9999))
		for i in roundi(float(pair[2]) * 60.0):
			await get_tree().physics_frame
		RenderingServer.render_loop_enabled = true
		await RenderingServer.frame_post_draw
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s/%s.png" % [out, pair[0]])
		RenderingServer.render_loop_enabled = false
	get_tree().quit()
