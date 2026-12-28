class_name AttackData
extends Resource
## Everything designers tune about one attack. Times are seconds from the start of the clip.

@export var id: StringName
@export var clip: StringName
@export var duration: float = 0.6
@export_group("Hit window")
@export var hit_start: float = 0.2
@export var hit_end: float = 0.35
@export var damage: float = 10.0
@export var knockback: float = 3.0
@export var heavy: bool = false
## Sphere centre relative to the attacker (x right, y up, z forward) and its radius.
@export var reach: Vector3 = Vector3(0, 1.0, 1.4)
@export var radius: float = 1.2
@export_group("Flow")
@export var stamina_cost: float = 10.0
@export var resonance_cost: float = 0.0
@export var resonance_gain: float = 8.0
## From this time a buffered attack may chain, and a dodge or movement may cancel.
@export var cancel_from: float = 0.4
@export var lunge_speed: float = 4.0
@export var lunge_start: float = 0.12
@export var lunge_end: float = 0.3
@export_group("Telegraph")
## 0 disables the ground marker.
@export var telegraph_radius: float = 0.0


func is_active(t: float) -> bool:
	return t >= hit_start and t < hit_end


func is_lunging(t: float) -> bool:
	return t >= lunge_start and t < lunge_end
