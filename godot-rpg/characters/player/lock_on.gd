class_name LockOn
extends Node
## Chooses and holds a combat target from the "targetable" group.

signal target_changed(target: Node3D)

@export var range_max: float = 14.0
@export var break_range: float = 18.0

var target: Node3D


func toggle(player: Player) -> void:
	if target:
		clear()
	else:
		_assign(_best(player, player.camera.yaw + PI, range_max, 1.3))


func clear() -> void:
	_assign(null)


## Gentle aim help for unlocked swings.
func soft_target(player: Player) -> Node3D:
	var wish := player.wish_direction()
	var yaw := atan2(wish.x, wish.z) if wish.length() > 0.2 else player.model.rotation.y
	return _best(player, yaw, 4.2, 1.2)


func _physics_process(_delta: float) -> void:
	if target == null:
		return
	if not is_instance_valid(target) or not target.is_in_group(&"targetable"):
		clear()
	elif (owner as Node3D).global_position.distance_to(target.global_position) > break_range:
		clear()


func _best(player: Player, yaw: float, max_dist: float, max_angle: float) -> Node3D:
	var best: Node3D = null
	var best_score := INF
	for node in get_tree().get_nodes_in_group(&"targetable"):
		var foe := node as Node3D
		var to := foe.global_position - player.global_position
		var dist := to.length()
		var angle := absf(angle_difference(yaw, atan2(to.x, to.z)))
		if dist > max_dist or (angle > max_angle and dist > 1.6):
			continue
		var score := dist + angle * 5.0
		if score < best_score:
			best_score = score
			best = foe
	return best


func _assign(value: Node3D) -> void:
	if target == value:
		return
	target = value
	target_changed.emit(value)
