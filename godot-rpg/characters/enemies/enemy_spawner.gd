class_name EnemySpawner
extends Marker3D
## Places one enemy unless its flag says it was already defeated. Waits for a quest step when asked.

@export var scene: PackedScene
@export var unique_id: StringName
@export var quest_id: StringName = &"quiet_bell"
## Appear only once the quest has started.
@export var needs_quest: bool = true

var enemy: Enemy


func _ready() -> void:
	QuestLog.quest_started.connect(func(_q: QuestState) -> void: try_spawn())
	try_spawn()


func try_spawn() -> void:
	if enemy or Game.has_flag(unique_id) or (needs_quest and QuestLog.step_of(quest_id) == &""):
		return
	enemy = scene.instantiate() as Enemy
	enemy.unique_id = unique_id
	enemy.position = position
	add_sibling.call_deferred(enemy)
