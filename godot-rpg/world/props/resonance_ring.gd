class_name ResonanceRing
extends MeshInstance3D
## Flat expanding ring of sound. Also used as the ground marker for enemy slams.

const SCENE := "res://world/props/resonance_ring.tscn"


static func spawn(from: Node3D, at: Vector3, radius: float, seconds: float, count: float, tint: Color = Color(1.0, 0.62, 0.2), telegraph: bool = false) -> ResonanceRing:
	var ring := (load(SCENE) as PackedScene).instantiate() as ResonanceRing
	from.get_parent().add_child(ring)
	ring.global_position = at + Vector3.UP * 0.12
	ring.scale = Vector3(radius, 1.0, radius)
	ring.set_instance_shader_parameter(&"tint", tint)
	ring.set_instance_shader_parameter(&"rings", 0.0 if telegraph else count)
	ring.set_instance_shader_parameter(&"fill", 1.0 if telegraph else 0.0)
	var tween := ring.create_tween()
	tween.tween_method(ring._advance, 0.0, 1.0 if telegraph else 1.3, seconds)
	tween.tween_callback(ring.queue_free)
	return ring


func _advance(t: float) -> void:
	set_instance_shader_parameter(&"t", t)
