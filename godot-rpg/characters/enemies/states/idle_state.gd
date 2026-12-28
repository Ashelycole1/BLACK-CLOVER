class_name EnemyIdleState
extends State

var enemy: Enemy


func bind(actor: Node3D) -> void:
	enemy = actor as Enemy

var _goal: Vector3
var _wait: float

func enter(_args: Dictionary) -> void:
	enemy.model.locomote()
	_goal = enemy.home
	_wait = randf_range(1.0, 3.0)


func tick(delta: float) -> void:
	if enemy.sees_player():
		Sfx.play(&"hush_alert", enemy.global_position, -4.0)
		machine.change(&"chase")
		return
	var to := _goal - enemy.global_position
	to.y = 0.0
	if to.length() > 0.5:
		enemy.steer(to.normalized() * enemy.data.walk_speed, delta)
		enemy.face(to, delta, 3.0)
		return
	enemy.steer(Vector3.ZERO, delta)
	_wait -= delta
	if _wait <= 0.0:
		_wait = randf_range(2.0, 4.5)
		_goal = enemy.home + Vector3(randf_range(-2.5, 2.5), 0, randf_range(-2.5, 2.5))
