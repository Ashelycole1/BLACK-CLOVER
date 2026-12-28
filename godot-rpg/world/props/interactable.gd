class_name Interactable
extends Area3D
## Something the player can use. Listeners connect to [signal used].

signal used(player: Player)

@export var prompt: String = "Use"
@export var enabled: bool = true


func _init() -> void:
	collision_layer = 1 << 4
	collision_mask = 0
	monitoring = false


func interact(player: Player) -> void:
	if enabled:
		used.emit(player)
