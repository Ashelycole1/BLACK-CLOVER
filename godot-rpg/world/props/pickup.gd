class_name Pickup
extends Node3D
## A quest item in the world. Collected ones are remembered as a flag so they never return.

@export var item_id: StringName = &"bell_pin"
@export var unique_id: StringName
@export var pretty_name: String = "bell pin"
## The item only shows while this quest is on one of these steps.
@export var quest_id: StringName = &"quiet_bell"
@export var visible_steps: Array[StringName] = [&"pins"]

@onready var area: Interactable = $Interactable
@onready var visual: Node3D = $Visual

var _t: float = 0.0


func _ready() -> void:
	area.used.connect(_on_used)
	QuestLog.quest_started.connect(func(_q: QuestState) -> void: _refresh())
	QuestLog.quest_changed.connect(func(_q: QuestState) -> void: _refresh())
	_refresh()


func _refresh() -> void:
	var on := QuestLog.step_of(quest_id) in visible_steps and not Game.has_flag(unique_id)
	visible = on
	area.enabled = on
	if on:
		add_to_group(&"objective")
	elif is_in_group(&"objective"):
		remove_from_group(&"objective")


func _process(delta: float) -> void:
	if not visible:
		return
	_t += delta
	visual.rotation.y = _t * 1.4
	visual.position.y = 0.55 + sin(_t * 2.0) * 0.08


func _on_used(player: Player) -> void:
	area.enabled = false
	Game.set_flag(unique_id)
	player.machine.change(&"busy", {"clip": &"pickup", "duration": 0.75, "look_at": self})
	Sfx.play(&"pickup", global_position, -2.0)
	await get_tree().create_timer(0.36, false).timeout
	ResonanceRing.spawn(self, global_position, 1.6, 0.6, 2.0)
	Events.item_collected.emit(item_id, unique_id)
	Events.toast.emit("Found a %s" % pretty_name)
	_refresh()
