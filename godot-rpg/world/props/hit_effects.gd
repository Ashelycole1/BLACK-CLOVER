class_name HitEffects
extends Node3D
## Pooled impact bursts plus a few frames of hit-stop.

const POOL := 5

@export var enabled_hit_stop: bool = true

var _sparks: Array[MeshInstance3D] = []
var _age: PackedFloat32Array = []
var _next: int = 0


func _ready() -> void:
	for i in POOL:
		var s := MeshInstance3D.new()
		s.mesh = load("res://world/props/spark_quad.tres") as Mesh
		s.visible = false
		s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(s)
		_sparks.append(s)
		_age.append(1.0)
	Events.hit_landed.connect(_on_hit)


func _on_hit(at: Vector3, heavy: bool) -> void:
	var s := _sparks[_next]
	s.global_position = at
	s.scale = Vector3.ONE * (1.7 if heavy else 1.1)
	s.visible = true
	_age[_next] = 0.0
	_next = (_next + 1) % POOL
	if enabled_hit_stop:
		Engine.time_scale = 0.06
		await get_tree().create_timer(0.075 if heavy else 0.045, true, false, true).timeout
		Engine.time_scale = 1.0


func _process(delta: float) -> void:
	for i in POOL:
		if _sparks[i].visible:
			_age[i] += delta * 4.5
			_sparks[i].set_instance_shader_parameter(&"t", _age[i])
			_sparks[i].visible = _age[i] < 1.0


func _exit_tree() -> void:
	Engine.time_scale = 1.0
