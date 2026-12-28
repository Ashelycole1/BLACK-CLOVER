class_name EnemyStaggerState
extends State

var enemy: Enemy


func bind(actor: Node3D) -> void:
	enemy = actor as Enemy

var _push: Vector3

func enter(args: Dictionary) -> void:
	var info: HitInfo = args["info"]
	enemy.model.play(&"hit")
	_push = Vector3.ZERO
	if info.source:
		_push = enemy.global_position - info.source.global_position
		_push.y = 0.0
		_push = _push.normalized() * info.knockback


func tick(_delta: float) -> void:
	enemy.velocity.x = _push.x * maxf(0.0, 1.0 - time / 0.22)
	enemy.velocity.z = _push.z * maxf(0.0, 1.0 - time / 0.22)
	if time >= enemy.data.stagger_time:
		machine.change(&"chase", {"pause": randf_range(0.3, 0.9)})
