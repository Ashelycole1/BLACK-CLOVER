class_name SwingTrail
extends MeshInstance3D
## Amber ribbon behind the hammer head. Reuses fixed arrays; nothing is allocated per frame.

const MAX := 14

@export var weapon: Node3D
@export var inner: float = 0.45
@export var outer: float = 1.02

var active: bool = false
var _mesh := ImmediateMesh.new()
var _a := PackedVector3Array()
var _b := PackedVector3Array()
var _count: int = 0


func _ready() -> void:
	mesh = _mesh
	top_level = true
	global_transform = Transform3D.IDENTITY
	_a.resize(MAX)
	_b.resize(MAX)


func restart() -> void:
	_count = 0


func stop() -> void:
	active = false


func _process(_delta: float) -> void:
	if active:
		for i in range(mini(_count, MAX - 1), 0, -1):
			_a[i] = _a[i - 1]
			_b[i] = _b[i - 1]
		_a[0] = weapon.global_position + weapon.global_basis.y * inner
		_b[0] = weapon.global_position + weapon.global_basis.y * outer
		_count = mini(_count + 1, MAX)
	elif _count > 0:
		_count -= 1
	_mesh.clear_surfaces()
	if _count < 3:
		return
	_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in _count:
		var fade := 1.0 - float(i) / _count
		var c := Color(1.0, 0.66, 0.26, fade * 0.65)
		_mesh.surface_set_color(c)
		_mesh.surface_set_uv(Vector2(fade, 0.0))
		_mesh.surface_add_vertex(_a[i])
		_mesh.surface_set_color(c)
		_mesh.surface_set_uv(Vector2(fade, 1.0))
		_mesh.surface_add_vertex(_b[i])
	_mesh.surface_end()
