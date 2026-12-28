class_name CharacterModel
extends Node3D
## Visual side of a character: drives the AnimationTree and per-instance shader values.
## The tree is a locomotion BlendSpace1D feeding a Transition node with one input per action clip.

@export var tree: AnimationTree
@export var meshes: Array[MeshInstance3D] = []
@export var blinks: bool = true

var clip: StringName = &"move"
var _speed: float = 0.0
var _blink_in: float = 2.0
var _flash: float = 0.0


func _ready() -> void:
	tree.active = true
	Settings.changed.connect(_apply_settings)
	_apply_settings()


func _apply_settings() -> void:
	for m in meshes:
		var mat := m.get_active_material(0) as ShaderMaterial
		m.material_overlay = OutlineMaterial.get_shared() if Settings.outlines else null
		m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if Settings.live_shadows else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		assert(mat != null)


func _process(delta: float) -> void:
	if blinks:
		_blink_in -= delta
		if _blink_in <= 0.0:
			_blink_in = randf_range(2.2, 5.0)
		set_param(&"blink", 1.0 if _blink_in < 0.12 else 0.0)
	if _flash > 0.0:
		_flash = maxf(0.0, _flash - delta * 6.0)
		set_param(&"flash", _flash)


## Ground speed in m/s; the blend space is laid out in real speeds so feet stay planted.
func set_speed(value: float, delta: float) -> void:
	_speed = lerpf(_speed, value, 1.0 - exp(-12.0 * delta))
	tree.set(&"parameters/move/blend_position", _speed)


func play(name_: StringName) -> void:
	clip = name_
	tree.set(&"parameters/action/transition_request", String(name_))


func locomote() -> void:
	if clip != &"move":
		play(&"move")


func flash() -> void:
	_flash = 1.0


func set_param(param: StringName, value: Variant) -> void:
	for m in meshes:
		m.set_instance_shader_parameter(param, value)
