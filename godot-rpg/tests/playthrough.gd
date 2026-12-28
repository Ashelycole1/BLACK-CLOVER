extends Node
## Plays The Quiet Bell from the title screen to the end through the input layer only.
## Logic only:   godot --headless --path . --fixed-fps 60 res://tests/playthrough.tscn
## With pictures: godot --path . --rendering-method gl_compatibility --fixed-fps 60 res://tests/playthrough.tscn -- <out dir>

const TIME_LIMIT := 600.0
const ROUTES := {
	"bram": [[-12, 5.5], [-4, 3], [0, 0], [6, -1.4], [7.6, -1.6]],
	"pin_jetty": [[6, -1.4], [0, 0], [-4, 3], [-12, 5.5], [-21, 7], [-27, 7], [-31.9, 7]],
	"pin_tower": [[-27, 7], [-21, 7], [-12, 5.5], [-4, 3], [-2, -7], [-4, -13.5], [-10.5, -16.5], [-12.6, -26.0]],
	"pin_yard": [[-10.5, -16.5], [-4, -13.5], [-2, -7], [0, 0], [6, -0.5], [13, 1.2], [20, -1.5], [22.2, -6.4]],
	"stones": [[20, -1.5], [13, 2.5], [12, 7.5], [15.6, 9.7], [20.3, 12.2], [25.0, 14.6], [30, 18.5], [33.5, 22.5]],
	"bell": [[33, 22], [25.0, 14.6], [20.3, 12.2], [15.6, 9.7], [6, 4.5], [0, 0], [-2, -7], [-4, -14], [-4, -18.9]],
	"home": [[-4, -14], [-2, -7], [0, 0], [6, -1.4], [7.6, -1.6]],
}

var out: String = ""
var clock: float = 0.0
var problems: PackedStringArray = []
var hits_taken: int = 0
var deaths: int = 0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		out = args[0]
		DirAccess.make_dir_recursive_absolute(out)
		# only the frames around each picture are drawn; needs --fixed-fps
		RenderingServer.render_loop_enabled = false
	seed(7)
	SaveGame.path = "user://playthrough_save.json"
	SaveGame.erase()
	Events.player_died.connect(func() -> void: deaths += 1)
	_run.call_deferred()


func _physics_process(delta: float) -> void:
	clock += delta
	if clock > TIME_LIMIT:
		problems.append("ran out of time")
		_finish()


func _run() -> void:
	reparent(get_tree().root)
	get_tree().current_scene = null   # so changing scene does not free this driver
	get_tree().change_scene_to_file("res://ui/title_screen.tscn")
	await _wait(0.5)
	await _picture("01_title")
	_expect(not (_scene().get_node("Menu/Continue") as Button).visible, "no Continue without a save")
	await _tap(&"ui_accept")
	await Events.player_spawned
	await _wait(2.6)
	await _picture("02_arrival")
	_expect(_step() == &"", "quest not started")

	await _walk("bram")
	await _use()
	await _wait(0.9)
	await _picture("03_bram")
	await _talk()
	_expect(_step() == &"pins", "Bram starts the search")

	await _walk("pin_jetty")
	await _picture("04_jetty")
	await _use()
	await _walk("pin_tower")
	await _use()

	# leave through the pause menu, then continue from the save
	var before := Game.player.global_position
	await _tap(&"pause")
	await _wait(0.3)
	await _picture("05_pause")
	for i in 2:
		await _tap(&"ui_down")
	await _tap(&"ui_accept")
	await _wait(0.6)
	_expect(_scene() is TitleScreen, "back at the title")
	Game.reset()
	await _tap(&"ui_accept")
	await Events.player_spawned
	await _wait(1.0)
	_expect(Game.player.global_position.distance_to(before) < 0.6, "continue restores position")
	var q := QuestLog.get_state(&"quiet_bell")
	_expect(q != null and q.progress_of(q.current_step()) == 2, "continue restores two pins")

	await _walk("pin_yard")
	await _use()
	_expect(_step() == &"hushlings", "three pins found")

	# stand still until defeated once, to prove that respawning keeps the quest
	await _walk("stones")
	await _picture("06_stones")
	var limit := clock + 60.0
	while deaths == 0 and clock < limit:
		await _steer_to(Vector3(39, 0, 28), 2.0)
	_release()
	_expect(deaths == 1, "standing still loses")
	await _wait(1.6)
	await _picture("07_defeat")
	await _wait(3.5)
	_expect(Game.player.health.current == 100.0 and _step() == &"hushlings", "respawn heals and keeps the quest")
	await _fight()
	_expect(_step() == &"ring", "stones are quiet")

	await _walk("bell")
	await _picture("10_tower")
	await _use()
	await _wait(0.1)
	await _picture("11_toll")
	await _wait(1.2)
	await _picture("12_toll_spreads")
	await _wait(6.0)
	_expect(_step() == &"return", "bell rung")
	_expect(Mood.hush < 0.01, "the hush has lifted")
	await _picture("13_morning")

	await _walk("home")
	await _use()
	await _talk()
	_expect(_step() == &"done", "quest complete")
	await _wait(1.0)
	await _picture("14_complete")
	var saved := SaveGame.read()
	_expect(saved.get("quests", [{}])[0].get("step") == "done", "completion is saved")
	_finish()


func _finish() -> void:
	set_physics_process(false)
	_release()
	SaveGame.erase()
	for p in problems:
		print("FAIL  ", p)
	print("PLAYTHROUGH %s  game time %.0f s, deaths %d (1 intended)" % ["PASSED" if problems.is_empty() else "FAILED", clock, deaths])
	get_tree().quit(0 if problems.is_empty() else 1)


# --- driving ---------------------------------------------------------------

func _scene() -> Node:
	return get_tree().current_scene


func _step() -> StringName:
	return QuestLog.step_of(&"quiet_bell")


func _expect(ok: bool, what: String) -> void:
	print("%s  %6.1fs  %s" % ["ok  " if ok else "FAIL", clock, what])
	if not ok:
		problems.append(what)


func _wait(seconds: float) -> void:
	var until := clock + seconds
	while clock < until:
		await get_tree().physics_frame


func _tap(action: StringName) -> void:
	for down: bool in [true, false]:
		var e := InputEventAction.new()
		e.action = action
		e.pressed = down
		Input.parse_input_event(e)
		await get_tree().physics_frame
		await get_tree().process_frame


func _release() -> void:
	for a: StringName in [&"move_left", &"move_right", &"move_forward", &"move_back", &"look_left", &"look_right"]:
		Input.action_release(a)


func _axis(neg: StringName, pos: StringName, v: float) -> void:
	Input.action_press(neg, maxf(-v, 0.0))
	Input.action_press(pos, maxf(v, 0.0))


## One physics frame of walking. Returns true on arrival.
func _steer_to(goal: Vector3, near: float, look: bool = true) -> bool:
	var p := Game.player
	var to := goal - p.global_position
	to.y = 0.0
	if to.length() < near:
		_release()
		await get_tree().physics_frame
		return true
	var dir := to.normalized().rotated(Vector3.UP, -p.camera.yaw)
	_axis(&"move_left", &"move_right", dir.x)
	_axis(&"move_forward", &"move_back", dir.z)
	if look:
		var turn := angle_difference(p.camera.yaw, atan2(-to.x, -to.z))
		_axis(&"look_left", &"look_right", clampf(-turn * 1.2, -1.0, 1.0) if absf(turn) > 0.25 else 0.0)
	await get_tree().physics_frame
	return false


func _walk(route: String) -> void:
	for point: Array in ROUTES[route]:
		var goal := Vector3(point[0], 0, point[1])
		var last := Game.player.global_position
		var stuck := 0.0
		var limit := clock + 25.0
		while not await _steer_to(goal, 0.45):
			var here := Game.player.global_position
			stuck = 0.0 if here.distance_to(last) > 0.02 else stuck + 1.0 / 60.0
			last = here
			if stuck > 0.5:
				stuck = 0.0
				await _tap(&"jump")
			if clock > limit:
				problems.append("stuck on route %s near %s, player at %s" % [route, point, here.snapped(Vector3.ONE * 0.1)])
				_finish()
				await _wait(9999)
	await _wait(0.15)


func _use() -> void:
	await _tap(&"interact")
	await _wait(1.1)


func _talk() -> void:
	var box := _scene().get_node("DialogueBox") as DialogueBox
	_expect(box.is_open(), "conversation opened")
	var guard := 0
	while box.is_open() and guard < 60:
		guard += 1
		await _tap(&"interact")
		await _wait(0.1)
	await _wait(0.4)


func _fight() -> void:
	var pictured := 0
	var limit := clock + 150.0
	while _step() == &"hushlings" and clock < limit:
		var p := Game.player
		if p.health.is_dead():
			_release()
			await _wait(4.5)
			continue
		var foe := _nearest()
		if foe == null:
			await get_tree().physics_frame
			continue
		var threat := _threat()
		if threat and not p.machine.is_in(&"dodge"):
			if pictured == 0 and threat.machine.current.time > 0.5:
				pictured = 1
				await _picture("08_telegraph")
			var away := (p.global_position - threat.global_position).rotated(Vector3.UP, 0.9)
			if _due(threat):
				await _steer_to(p.global_position + away.normalized() * 4.0, 0.1, false)
				await _tap(&"dodge")
				continue
		if p.resonance.current >= 40.0 and p.global_position.distance_to(foe.global_position) < 4.0:
			await _tap(&"skill")
			await _wait(0.5)
			if pictured == 1:
				pictured = 2
				await _picture("09_toll_skill")
			await _wait(0.4)
			continue
		if await _steer_to(foe.global_position, 2.0):
			await _tap(&"attack")
			await _wait(0.12)
	_release()
	await _wait(1.0)


func _nearest() -> Node3D:
	var best: Node3D = null
	for n in get_tree().get_nodes_in_group(&"targetable"):
		var d := (n as Node3D).global_position.distance_to(Game.player.global_position)
		if best == null or d < best.global_position.distance_to(Game.player.global_position):
			best = n as Node3D
	return best


func _threat() -> Enemy:
	for n in get_tree().get_nodes_in_group(&"enemy"):
		var e := n as Enemy
		if e.machine.is_in(&"attack") and e.global_position.distance_to(Game.player.global_position) < 4.2:
			return e
	return null


func _due(e: Enemy) -> bool:
	var start := 1.05 if e.model.clip == &"attack_slam" else 0.76
	return e.machine.current.time > start - 0.16 and e.machine.current.time < start + 0.05


func _picture(name_: String) -> void:
	if out == "":
		return
	RenderingServer.render_loop_enabled = true
	for i in 4:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [out, name_])
	RenderingServer.render_loop_enabled = false
