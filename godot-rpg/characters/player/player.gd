class_name Player
extends CharacterBody3D
## Maren. Holds components and shared movement helpers; behaviour lives in the state nodes.

@export_group("Movement")
@export var run_speed: float = 5.0
@export var acceleration: float = 32.0
@export var turn_speed: float = 13.0
@export var jump_velocity: float = 8.2
@export var coyote_time: float = 0.12
@export_group("Combat data")
@export var combo: Array[AttackData] = []
@export var skill: AttackData
@export var dodge: DodgeData
@export var input_buffer: float = 0.22

@onready var model: CharacterModel = $Model
@onready var machine: StateMachine = $StateMachine
@onready var health: Health = $Health
@onready var stamina: Gauge = $Stamina
@onready var resonance: Gauge = $Resonance
@onready var melee: MeleeAttack = $Model/Melee
@onready var interactor: Interactor = $Interactor
@onready var lock_on: LockOn = $LockOn
@onready var trail: SwingTrail = $SwingTrail

var camera: PlayerCamera
## Combo index carried between attack states.
var combo_step: int = 0
var _buffered: Dictionary[StringName, float] = {}
var _air_time: float = 0.0
var _gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")
var _footstep: float = 0.0


func _ready() -> void:
	health.damaged.connect(_on_damaged)
	health.died.connect(func() -> void: machine.change(&"dead"))
	health.evaded.connect(func(_i: HitInfo) -> void: Sfx.play(&"evade", global_position, -6.0))
	melee.landed.connect(_on_landed)
	Events.dialogue_requested.connect(func(_d: DialogueData, who: Node3D) -> void: machine.change(&"busy", {"look_at": who}))
	Events.dialogue_finished.connect(func(_id: StringName) -> void: if machine.is_in(&"busy"): machine.change(&"move"))
	machine.setup(self)


func _unhandled_input(event: InputEvent) -> void:
	for action: StringName in [&"attack", &"dodge", &"jump", &"skill"]:
		if event.is_action_pressed(action):
			_buffered[action] = input_buffer
	if event.is_action_pressed(&"interact") and machine.is_in(&"move"):
		interactor.activate(self)
	if event.is_action_pressed(&"lock_on"):
		lock_on.toggle(self)


func _physics_process(delta: float) -> void:
	for action in _buffered:
		_buffered[action] -= delta
	_air_time = 0.0 if is_on_floor() else _air_time + delta
	machine.tick(delta)
	if not is_on_floor():
		velocity.y = maxf(velocity.y - _gravity * delta, -30.0)
	move_and_slide()
	model.set_param(&"charge", clampf(resonance.current / skill.resonance_cost, 0.0, 1.0) * 0.6)


# --- input helpers -------------------------------------------------------

## True once if [param action] was pressed within the buffer window.
func consume(action: StringName) -> bool:
	if _buffered.get(action, 0.0) > 0.0:
		_buffered[action] = 0.0
		return true
	return false


## Stick or key direction on the ground plane, relative to the camera. Length 0..1.
func wish_direction() -> Vector3:
	var v := Input.get_vector(&"move_left", &"move_right", &"move_forward", &"move_back")
	var yaw := camera.yaw if camera else 0.0
	return Vector3(v.x, 0, v.y).rotated(Vector3.UP, yaw)


# --- movement helpers ----------------------------------------------------

func forward() -> Vector3:
	return model.global_basis.z


func steer(target: Vector3, delta: float, accel: float = acceleration) -> void:
	var flat := Vector3(velocity.x, 0, velocity.z).move_toward(target, accel * delta)
	velocity.x = flat.x
	velocity.z = flat.z


func face(direction: Vector3, delta: float, speed: float = turn_speed) -> void:
	if direction.length_squared() < 0.01:
		return
	var yaw := atan2(direction.x, direction.z)
	model.rotation.y = lerp_angle(model.rotation.y, yaw, 1.0 - exp(-speed * delta))


## Direction to the lock-on target, else the nearest foe roughly ahead, else the stick.
func aim_direction() -> Vector3:
	var target := lock_on.target if lock_on.target else lock_on.soft_target(self)
	if target:
		var to := target.global_position - global_position
		to.y = 0.0
		return to.normalized()
	return wish_direction()


func can_jump() -> bool:
	return _air_time < coyote_time


func footsteps(delta: float) -> void:
	var speed := Vector2(velocity.x, velocity.z).length()
	if not is_on_floor() or speed < 1.0:
		_footstep = 0.18
		return
	_footstep -= delta * speed
	if _footstep <= 0.0:
		_footstep = 1.45
		Sfx.play(&"step", global_position, -17.0)


## Shared exits: returns true when a buffered action took over.
func try_actions(allow_jump: bool = true) -> bool:
	if consume(&"dodge") and stamina.spend(dodge.stamina_cost):
		machine.change(&"dodge")
		return true
	if consume(&"skill"):
		if resonance.spend(skill.resonance_cost):
			machine.change(&"skill")
			return true
		Events.toast.emit("Resonance is too low. Land hits to build it.")
	if consume(&"attack") and stamina.spend(combo[combo_step].stamina_cost):
		machine.change(&"attack")
		return true
	if allow_jump and can_jump() and consume(&"jump"):
		velocity.y = jump_velocity
		_air_time = coyote_time
		machine.change(&"air", {"jumped": true})
		return true
	return false


# --- reactions -----------------------------------------------------------

func _on_damaged(info: HitInfo) -> void:
	model.flash()
	Events.camera_shake.emit(0.35 if info.heavy else 0.2)
	Sfx.play(&"hurt", global_position, -4.0)
	if not health.is_dead():
		machine.change(&"hit", {"info": info})


func _on_landed(_box: Hurtbox, info: HitInfo) -> void:
	var gain := combo[combo_step].resonance_gain if machine.is_in(&"attack") else 0.0
	resonance.add(gain)
	Events.hit_landed.emit(info.point, info.heavy)
	Events.camera_shake.emit(0.28 if info.heavy else 0.14)
	Sfx.play(&"clang", info.point, -3.0, 0.8 if info.heavy else 1.0)


func revive(at: Vector3, yaw: float) -> void:
	velocity = Vector3.ZERO
	global_position = at
	model.rotation.y = yaw
	health.restore()
	stamina.add(INF)
	resonance.add(-INF)
	lock_on.clear()
	reset_physics_interpolation()
	machine.change(&"move")


func to_dict() -> Dictionary:
	return {"x": global_position.x, "y": global_position.y, "z": global_position.z, "yaw": model.rotation.y, "health": health.current, "resonance": resonance.current}


func from_dict(d: Dictionary) -> void:
	if d.is_empty():
		return
	global_position = Vector3(d.x, d.y + 0.05, d.z)
	model.rotation.y = d.yaw
	health.current = clampf(d.health, 1.0, health.maximum)
	health.restore(0.0)
	resonance.add(float(d.resonance) - resonance.current)
