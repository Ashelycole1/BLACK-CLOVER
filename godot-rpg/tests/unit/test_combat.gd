extends TestCase
## Hit windows, dodge invulnerability and the meters, using the shipped data files.

const ATTACKS := ["combo_1", "combo_2", "combo_3", "skill_toll", "hush_rake", "hush_slam"]


func test_hit_window_edges() -> void:
	for id: String in ATTACKS:
		var a := load("res://data/combat/%s.tres" % id) as AttackData
		check(not a.is_active(0.0), id + " harmless at start")
		check(not a.is_active(a.hit_start - 0.001), id + " harmless just before")
		check(a.is_active(a.hit_start), id + " active on first instant")
		check(a.is_active(a.hit_end - 0.001), id + " active on last instant")
		check(not a.is_active(a.hit_end), id + " harmless after")
		check(a.hit_end < a.duration and a.cancel_from <= a.duration, id + " window inside the clip")


func test_enemy_tells_are_long_enough() -> void:
	for id: String in ["hush_rake", "hush_slam"]:
		check((load("res://data/combat/%s.tres" % id) as AttackData).hit_start >= 0.6, id + " gives 0.6 s of warning")


func test_melee_strikes_once_per_swing_inside_window_only() -> void:
	var swing := load("res://data/combat/combo_1.tres") as AttackData
	var attacker := Node3D.new()
	var melee := MeleeAttack.new()
	attacker.add_child(melee)
	melee.owner = attacker
	host.add_child(attacker)
	var foe := _target(Vector3(0, 0, 1.3), Hurtbox.Team.ENEMY)
	var friend := _target(Vector3(0.3, 0, 1.3), Hurtbox.Team.PLAYER)
	for i in 3:
		await host.get_tree().physics_frame
	melee.begin()
	equal(melee.tick(swing, swing.hit_start - 0.02), 0, "nothing before the window")
	equal(foe.health.current, 50.0, "no early damage")
	equal(melee.tick(swing, swing.hit_start + 0.01), 1, "hit in window")
	equal(foe.health.current, 50.0 - swing.damage, "damage applied")
	equal(melee.tick(swing, swing.hit_start + 0.04), 0, "same swing cannot hit twice")
	equal(friend.health.current, 50.0, "allies are safe")
	melee.begin()
	equal(melee.tick(swing, swing.hit_end + 0.01), 0, "nothing after the window")
	foe.position = Vector3(0, 0, 9)
	for i in 3:
		await host.get_tree().physics_frame
	equal(melee.tick(swing, swing.hit_start + 0.01), 0, "out of reach")
	for n: Node in [attacker, foe.get_parent(), friend.get_parent()]:
		n.queue_free()


func _target(at: Vector3, team: Hurtbox.Team) -> Hurtbox:
	var body := Node3D.new()
	var health := Health.new()
	health.maximum = 50.0
	var box := Hurtbox.new()
	box.team = team
	box.health = health
	box.position = at + Vector3.UP
	var shape := CollisionShape3D.new()
	shape.shape = SphereShape3D.new()
	box.add_child(shape)
	body.add_child(health)
	body.add_child(box)
	host.add_child(body)
	return box


func test_health_gate() -> void:
	var h := Health.new()
	h.maximum = 40.0
	host.add_child(h)
	var log_: Array[String] = []
	h.evaded.connect(func(_i: HitInfo) -> void: log_.append("evaded"))
	h.died.connect(func() -> void: log_.append("died"))
	h.invulnerable = true
	check(not h.take_hit(HitInfo.new(30)), "invulnerable refuses the hit")
	equal(h.current, 40.0, "no damage while invulnerable")
	h.invulnerable = false
	check(h.take_hit(HitInfo.new(30)), "hit lands")
	h.take_hit(HitInfo.new(30))
	check(h.is_dead(), "dead")
	check(not h.take_hit(HitInfo.new(30)), "the dead cannot be hit")
	equal(log_, ["evaded", "died"] as Array[String], "signals once each")
	h.queue_free()


func test_stamina_spends_waits_then_regenerates() -> void:
	var g := Gauge.new()
	g.regen_per_second = 10.0
	g.regen_delay = 0.5
	g.set_physics_process(false)
	host.add_child(g)
	g.set_physics_process(false)
	check(g.spend(60), "can spend")
	check(not g.spend(60), "cannot overspend")
	equal(g.current, 40.0, "refused spending costs nothing")
	g.tick(0.4)
	equal(g.current, 40.0, "waits first")
	g.tick(0.2)
	g.tick(1.0)
	check(g.current > 45.0, "then refills")
	g.queue_free()
