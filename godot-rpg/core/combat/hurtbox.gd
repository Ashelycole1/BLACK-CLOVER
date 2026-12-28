class_name Hurtbox
extends Area3D
## Marks a body part that can be hit; forwards to the owner's [Health].

enum Team { PLAYER, ENEMY }

@export var team: Team = Team.ENEMY
@export var health: Health


func _init() -> void:
	collision_layer = 1 << 3
	collision_mask = 0
	monitoring = false
