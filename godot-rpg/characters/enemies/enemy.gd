class_name Enemy
extends CharacterBody3D
## Shared enemy body: health, senses, steering and defeat. Decisions live in the state nodes.

@export var data: EnemyData
@export var unique_id: StringName

@onready var model: CharacterModel = $Model
@onready var machine: StateMachine = $StateMachine
@onready var health: Health = $Health
@onready var melee: MeleeAttack = $Model/Melee
@onready var shape: CollisionShape3D = $Shape

var home: Vector3
var player: Player
var _gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")

## Only one foe commits to an attack at a time, so tells never overlap.
static var _attacker: Enemy


func _ready() -> void:
	home = global_position
	health.maximum = data.health
	health.restore()
	health.damaged.connect(_on_damaged)
	health.died.connect(func() -> void: machine.change(&"dead"))
	add_to_group(&"targetable")
	add_to_group(&"enemy")
	add_to_group(&"objective")
	Events.player_respawned.connect(reset)
	model.set_param(&"charge_color", Color(0.55, 0.80, 1.0))
	machine.setup(self)


func _physics_process(delta: float) -> void:
	if player == null:
		player = Game.player
	machine.tick(delta)
	if not is_on_floor():
		velocity.y -= _gravity * delta
	move_and_slide()


func sees_player() -> bool:
	if player == null or player.health.is_dead() or player.machine.is_in(&"busy"):
		return false
	return to_player().length() < data.sight and player.global_position.distance_to(home) < data.leash


func to_player() -> Vector3:
	var v := player.global_position - global_position
	v.y = 0.0
	return v


func steer(target: Vector3, delta: float, accel: float = 14.0) -> void:
	# keep a little room between foes
	for other in get_tree().get_nodes_in_group(&"enemy"):
		var away := global_position - (other as Node3D).global_position
		away.y = 0.0
		if other != self and away.length() < 1.6 and target != Vector3.ZERO:
			target += away.normalized() * 1.2
	var flat := Vector3(velocity.x, 0, velocity.z).move_toward(target, accel * delta)
	velocity.x = flat.x
	velocity.z = flat.z
	model.set_speed(flat.length(), delta)


func face(direction: Vector3, delta: float, speed: float = 7.0) -> void:
	if direction.length_squared() > 0.01:
		model.rotation.y = lerp_angle(model.rotation.y, atan2(direction.x, direction.z), 1.0 - exp(-speed * delta))


func claim_attack() -> bool:
	if is_instance_valid(_attacker) and _attacker != self and _attacker.machine.is_in(&"attack"):
		return false
	_attacker = self
	return true


func reset() -> void:
	if health.is_dead():
		return
	global_position = home
	velocity = Vector3.ZERO
	health.restore()
	machine.change(&"idle")


func _on_damaged(info: HitInfo) -> void:
	model.flash()
	if health.is_dead():
		return
	# a committed slam cannot be interrupted by light hits
	if machine.is_in(&"attack") and not info.heavy and (machine.current as EnemyAttackState).armored():
		return
	machine.change(&"stagger", {"info": info})
