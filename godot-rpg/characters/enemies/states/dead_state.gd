class_name EnemyDeadState
extends State

var enemy: Enemy


func bind(actor: Node3D) -> void:
	enemy = actor as Enemy

var _gone: bool = false

func enter(_args: Dictionary) -> void:
	enemy.model.play(&"death")
	enemy.shape.set_deferred(&"disabled", true)
	for group: StringName in [&"targetable", &"enemy", &"objective"]:
		enemy.remove_from_group(group)
	Sfx.play(&"hush_death", enemy.global_position, 0.0)
	Game.set_flag(enemy.unique_id)
	Events.enemy_defeated.emit(enemy.data.kind, enemy.unique_id)


func tick(_delta: float) -> void:
	enemy.velocity = Vector3.ZERO if enemy.is_on_floor() or time > 0.5 else enemy.velocity
	enemy.model.set_param(&"dissolve", clampf((time - 1.0) / 1.3, 0.0, 1.0))
	if time > 2.4 and not _gone:
		_gone = true
		enemy.queue_free()
