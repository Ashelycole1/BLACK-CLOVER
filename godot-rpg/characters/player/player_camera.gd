class_name PlayerCamera
extends Node3D
## Third-person rig: yaw/pitch pivot, sphere-cast spring arm, lock-on framing and shake.

@export var distance: float = 4.3
@export var height: float = 1.55
@export var min_pitch: float = -1.15
@export var max_pitch: float = 0.55

@onready var arm: SpringArm3D = $Pitch/Arm
@onready var pitch_node: Node3D = $Pitch
@onready var camera: Camera3D = $Pitch/Arm/Camera

var player: Player
var yaw: float = 0.0
var pitch: float = -0.20
var _shake: float = 0.0
var _focus: Vector3


func _ready() -> void:
	Events.camera_shake.connect(func(s: float) -> void: _shake = maxf(_shake, s))
	arm.spring_length = distance


func follow(target: Player) -> void:
	player = target
	target.camera = self
	arm.add_excluded_object(target.get_rid())
	snap()


func snap() -> void:
	yaw = player.model.rotation.y + PI
	pitch = -0.20
	_focus = player.global_position + Vector3.UP * height
	_place()


func _unhandled_input(event: InputEvent) -> void:
	var motion := event as InputEventMouseMotion
	if motion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		yaw -= motion.relative.x * Settings.mouse_sensitivity
		pitch -= motion.relative.y * Settings.mouse_sensitivity * (-1.0 if Settings.invert_y else 1.0)


func _process(delta: float) -> void:
	if player == null:
		return
	var stick := Input.get_vector(&"look_left", &"look_right", &"look_up", &"look_down")
	yaw -= stick.x * Settings.stick_sensitivity * delta
	pitch -= stick.y * Settings.stick_sensitivity * 0.7 * delta * (-1.0 if Settings.invert_y else 1.0)
	var target := player.lock_on.target
	if target:
		var to := target.global_position - player.global_position
		yaw = lerp_angle(yaw, atan2(-to.x, -to.z), 1.0 - exp(-7.0 * delta))
		pitch = lerpf(pitch, -0.26, 1.0 - exp(-4.0 * delta))
	pitch = clampf(pitch, min_pitch, max_pitch)
	var goal := player.global_position + Vector3.UP * height
	# trail a little on the ground plane, follow height more softly so jumps feel grounded
	var k := 1.0 - exp(-16.0 * delta)
	_focus.x = lerpf(_focus.x, goal.x, k)
	_focus.z = lerpf(_focus.z, goal.z, k)
	_focus.y = lerpf(_focus.y, goal.y, 1.0 - exp(-9.0 * delta))
	_place()
	_shake = maxf(0.0, _shake - delta * 1.6)
	var s := _shake * _shake
	camera.h_offset = 0.28 + randf_range(-s, s) * 0.5
	camera.v_offset = randf_range(-s, s) * 0.5


func _place() -> void:
	global_position = _focus
	rotation = Vector3(0, yaw, 0)
	pitch_node.rotation.x = pitch
