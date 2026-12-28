class_name GreatBell
extends Node3D
## The Quiet Bell. Maren strikes it with her hammer; it swings, sounds, and wakes the valley.

@export var quest_id: StringName = &"quiet_bell"
@export var ready_step: StringName = &"ring"
@export var object_id: StringName = &"great_bell"

@onready var pivot: Node3D = $Pivot
@onready var area: Interactable = $Interactable

var _swing: float = 0.0
var _t: float = 0.0


func _ready() -> void:
	area.used.connect(_on_used)
	QuestLog.quest_started.connect(func(_q: QuestState) -> void: _refresh())
	QuestLog.quest_changed.connect(func(_q: QuestState) -> void: _refresh())
	_refresh()


func _refresh() -> void:
	area.enabled = QuestLog.step_of(quest_id) == ready_step
	if area.enabled:
		add_to_group(&"objective")
	elif is_in_group(&"objective"):
		remove_from_group(&"objective")


func _process(delta: float) -> void:
	if _swing <= 0.001:
		return
	_t += delta
	_swing *= exp(-0.32 * delta)
	pivot.rotation.x = sin(_t * 2.1) * _swing


func _on_used(player: Player) -> void:
	area.enabled = false
	player.machine.change(&"busy", {"clip": &"attack3", "duration": 1.6, "look_at": self})
	await get_tree().create_timer(0.48, false).timeout
	_t = 0.0
	_swing = 0.34
	var at := pivot.global_position + Vector3.DOWN * 2.5
	Sfx.play(&"toll_great", at, 6.0)
	Events.camera_shake.emit(0.75)
	ResonanceRing.spawn(self, global_position + Vector3.UP * 0.4, 16.0, 1.8, 3.0)
	Game.set_flag(&"bell_rung")
	Mood.toll(global_position)
	Events.bell_rung.emit(global_position)
	Events.object_used.emit(object_id)
