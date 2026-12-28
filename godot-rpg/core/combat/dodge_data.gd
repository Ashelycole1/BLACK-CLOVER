class_name DodgeData
extends Resource

@export var duration: float = 0.5
@export var speed: float = 9.5
@export var move_time: float = 0.34
@export var stamina_cost: float = 22.0
@export var invulnerable_from: float = 0.03
@export var invulnerable_until: float = 0.32
@export var cancel_from: float = 0.38


func is_invulnerable(t: float) -> bool:
	return t >= invulnerable_from and t < invulnerable_until
