class_name EnemyData
extends Resource

@export var kind: StringName
@export var display_name: String
@export var health: float = 60.0
@export var walk_speed: float = 1.5
@export var run_speed: float = 3.6
@export var sight: float = 11.0
@export var leash: float = 17.0
@export var stagger_time: float = 0.45
@export var attacks: Array[AttackData] = []
## Seconds of circling between attacks.
@export var pause_min: float = 0.9
@export var pause_max: float = 1.9
