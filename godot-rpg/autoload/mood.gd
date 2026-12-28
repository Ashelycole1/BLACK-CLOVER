extends Node
## The Hush: one number that drains colour and thickens mist everywhere (1 = silenced, 0 = restored).
## Shaders read it through global uniforms; regions listen to [signal changed] for sky, fog and sun.

signal changed(hush: float)

const RING_SPEED := 26.0
const RING_END := 190.0

var hush: float = 1.0
var _tween: Tween


func set_hush(value: float) -> void:
	if _tween:
		_tween.kill()
	RenderingServer.global_shader_parameter_set(&"toll_radius", 0.0)
	_apply(value)


## Colour returns behind a ring of sound that spreads from [param origin].
func toll(origin: Vector3) -> void:
	if _tween:
		_tween.kill()
	RenderingServer.global_shader_parameter_set(&"toll_origin", origin)
	_tween = create_tween()
	_tween.tween_method(_set_radius, 0.0, RING_END, RING_END / RING_SPEED)
	_tween.parallel().tween_method(_emit_only, hush, 0.0, 6.0).set_trans(Tween.TRANS_SINE)
	_tween.tween_callback(set_hush.bind(0.0))


func _set_radius(r: float) -> void:
	RenderingServer.global_shader_parameter_set(&"toll_radius", r)


## Sky and fog clear gradually while surfaces wait for the ring to reach them.
func _emit_only(value: float) -> void:
	hush = value
	changed.emit(value)


func _apply(value: float) -> void:
	hush = value
	RenderingServer.global_shader_parameter_set(&"hush", value)
	changed.emit(value)
