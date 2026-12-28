class_name EnemyChaseState
extends State

var enemy: Enemy


func bind(actor: Node3D) -> void:
	enemy = actor as Enemy

var _pause: float
var _side: float

## Close in, then circle at arm's length until it is this one's turn to strike.

func enter(args: Dictionary) -> void:
	enemy.model.locomote()
	_pause = args.get("pause", randf_range(0.2, 0.7))
	_side = 1.0 if randf() > 0.5 else -1.0


func tick(delta: float) -> void:
	if not enemy.sees_player():
		machine.change(&"idle")
		return
	var to := enemy.to_player()
	var dist := to.length()
	var dir := to.normalized()
	enemy.face(to, delta)
	_pause -= delta
	if dist > 4.2:
		enemy.steer(dir * enemy.data.run_speed, delta)
	elif _pause > 0.0:
		var orbit := dir.cross(Vector3.UP) * _side * enemy.data.walk_speed
		enemy.steer(orbit + dir * clampf(dist - 3.2, -1.0, 1.0), delta)
	elif enemy.claim_attack():
		if dist > 2.3:
			enemy.steer(dir * enemy.data.run_speed, delta)
		else:
			var pick := enemy.data.attacks[randi() % enemy.data.attacks.size()]
			machine.change(&"attack", {"attack": pick})
	else:
		_pause = 0.4
