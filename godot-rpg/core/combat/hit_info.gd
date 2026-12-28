class_name HitInfo
extends RefCounted

var damage: float
var knockback: float
var heavy: bool
var source: Node3D
var point: Vector3


func _init(p_damage: float = 0.0, p_source: Node3D = null, p_knockback: float = 0.0, p_heavy: bool = false, p_point: Vector3 = Vector3.ZERO) -> void:
	damage = p_damage
	source = p_source
	knockback = p_knockback
	heavy = p_heavy
	point = p_point
