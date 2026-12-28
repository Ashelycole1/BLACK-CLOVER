extends TestCase
## The real Player and Hushling scenes on a flat floor.

var player: Player
var floor_: StaticBody3D


func before_each() -> void:
	Game.reset()
	floor_ = StaticBody3D.new()
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(60, 1, 60)
	shape.shape = box
	shape.position.y = -0.5
	floor_.add_child(shape)
	host.add_child(floor_)
	player = (load("res://characters/player/player.tscn") as PackedScene).instantiate() as Player
	host.add_child(player)
	Game.player = player
	await _frames(6)


func after_each() -> void:
	for a: StringName in InputMap.get_actions():
		Input.action_release(a)
	Game.player = null
	player.queue_free()
	floor_.queue_free()
	await _frames(2)


func _frames(n: int) -> void:
	for i in n:
		await host.get_tree().physics_frame


func _press(action: StringName) -> void:
	for down: bool in [true, false]:
		var e := InputEventAction.new()
		e.action = action
		e.pressed = down
		Input.parse_input_event(e)
	Input.flush_buffered_events()


func test_dodge_ignores_damage_then_becomes_vulnerable() -> void:
	_press(&"dodge")
	await _frames(6)
	check(player.machine.is_in(&"dodge"), "dodging")
	check(player.health.invulnerable, "invulnerable mid dodge")
	player.health.take_hit(HitInfo.new(25))
	equal(player.health.current, 100.0, "slam passes through")
	await _frames(17)
	check(not player.health.invulnerable, "window closes before the clip ends")
	player.health.take_hit(HitInfo.new(25))
	equal(player.health.current, 75.0, "late hit lands")


func test_dodge_costs_stamina() -> void:
	player.stamina.current = 5.0
	_press(&"dodge")
	await _frames(4)
	check(not player.machine.is_in(&"dodge"), "too tired to dodge")


func test_three_hit_combo_chains() -> void:
	var seen: Array[StringName] = []
	for i in 130:
		if i % 8 == 0 and i < 80:
			_press(&"attack")
		await _frames(1)
		if player.machine.is_in(&"attack") and (seen.is_empty() or seen[-1] != player.model.clip):
			seen.append(player.model.clip)
	equal(seen.slice(0, 3), [&"attack1", &"attack2", &"attack3"] as Array[StringName], "combo order")


func test_skill_needs_resonance() -> void:
	_press(&"skill")
	await _frames(3)
	check(not player.machine.is_in(&"skill"), "refused when empty")
	player.resonance.add(50)
	await _frames(20)
	_press(&"skill")
	await _frames(3)
	check(player.machine.is_in(&"skill"), "allowed when charged")
	equal(player.resonance.current, 10.0, "cost paid")


func test_jump_leaves_and_returns_to_ground() -> void:
	_press(&"jump")
	await _frames(14)
	check(player.global_position.y > 0.8, "airborne")
	await _frames(60)
	check(player.is_on_floor() and player.machine.is_in(&"move"), "landed")


func test_player_death_state() -> void:
	player.health.take_hit(HitInfo.new(500))
	check(player.machine.is_in(&"dead"), "dead")
	player.revive(Vector3.ZERO, 0.0)
	check(player.machine.is_in(&"move") and player.health.current == 100.0, "revived whole")


func test_hushling_fights_and_can_be_beaten() -> void:
	var foe := (load("res://characters/enemies/hushling.tscn") as PackedScene).instantiate() as Enemy
	foe.unique_id = &"test_foe"
	foe.position = Vector3(0, 0, 5)
	host.add_child(foe)
	var attacked := false
	for i in 420:
		await _frames(1)
		attacked = attacked or foe.machine.is_in(&"attack")
		if player.health.current < 100.0:
			break
	check(attacked, "it attacks")
	check(player.health.current < 100.0, "a standing player gets hit")
	foe.health.take_hit(HitInfo.new(500))
	check(Game.has_flag(&"test_foe"), "defeat is remembered")
	await _frames(170)
	check(not is_instance_valid(foe), "body fades away")
