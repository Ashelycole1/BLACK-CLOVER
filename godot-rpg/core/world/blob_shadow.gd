class_name BlobShadow
extends RayCast3D
## Soft contact shadow that stays on the ground while its owner jumps.

@export var size: float = 1.1

@onready var quad: MeshInstance3D = $Quad


func _ready() -> void:
	quad.top_level = true


func _process(_delta: float) -> void:
	quad.visible = is_colliding()
	if not quad.visible:
		return
	var normal := get_collision_normal()
	var gap := maxf(0.0, global_position.y - get_collision_point().y - 0.5)
	var spread := size * (1.0 + gap * 0.25)
	var side := normal.cross(Vector3.FORWARD).normalized()
	quad.global_transform = Transform3D(Basis(side * spread, normal, side.cross(normal) * spread), get_collision_point() + normal * 0.035)
	quad.set_instance_shader_parameter(&"strength", 0.55 / (1.0 + gap))
