class_name MeleeAttack
extends Node3D
## Sweeps a sphere in front of the attacker while an [AttackData] hit window is open.
## Each target is struck at most once per swing.

signal landed(target: Hurtbox, info: HitInfo)

@export var team: Hurtbox.Team = Hurtbox.Team.PLAYER

var _shape := SphereShape3D.new()
var _query := PhysicsShapeQueryParameters3D.new()
var _struck: Array[Hurtbox] = []


func _ready() -> void:
	_query.shape = _shape
	_query.collide_with_areas = true
	_query.collide_with_bodies = false
	_query.collision_mask = 1 << 3


func begin() -> void:
	_struck.clear()


## Call every physics frame with the time since the attack began.
func tick(attack: AttackData, time: float) -> int:
	if not attack.is_active(time):
		return 0
	_shape.radius = attack.radius
	# the visual forward of characters is +Z
	_query.transform = Transform3D(Basis.IDENTITY, global_transform * attack.reach)
	var hits := 0
	for result: Dictionary in get_world_3d().direct_space_state.intersect_shape(_query, 12):
		var box := result.collider as Hurtbox
		if box == null or box.team == team or box in _struck:
			continue
		_struck.append(box)
		var point := box.global_position.lerp(_query.transform.origin, 0.4)
		var info := HitInfo.new(attack.damage, owner as Node3D, attack.knockback, attack.heavy, point)
		if box.health.take_hit(info):
			hits += 1
			landed.emit(box, info)
	return hits
