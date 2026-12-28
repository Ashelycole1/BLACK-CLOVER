class_name Interactor
extends Area3D
## Tracks nearby [Interactable]s and keeps the on-screen prompt current.

var _near: Array[Interactable] = []
var _current: Interactable


func _init() -> void:
	collision_layer = 0
	collision_mask = 1 << 4


func _ready() -> void:
	area_entered.connect(func(a: Area3D) -> void: if a is Interactable: _near.append(a as Interactable))
	area_exited.connect(func(a: Area3D) -> void: _near.erase(a))


func _physics_process(_delta: float) -> void:
	var best: Interactable = null
	if (owner as Player).machine.is_in(&"move"):
		var best_d := INF
		for it in _near:
			var d := global_position.distance_squared_to(it.global_position)
			if is_instance_valid(it) and it.enabled and d < best_d:
				best = it
				best_d = d
	if best != _current:
		_current = best
		Events.prompt_changed.emit(best.prompt if best else "")


func activate(player: Player) -> bool:
	if _current == null or not _current.enabled:
		return false
	_current.interact(player)
	return true
