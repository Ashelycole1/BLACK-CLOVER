class_name Npc
extends CharacterBody3D
## A villager who talks. Which conversation plays is decided by [member rules].

@export var npc_id: StringName
@export var display_name: String
@export var rules: Array[DialogueRule] = []
@export var objective_steps: Array[StringName] = []
@export var quest_id: StringName = &"quiet_bell"

@onready var model: CharacterModel = $Model
@onready var area: Interactable = $Interactable

var _home_yaw: float
var _look: Node3D
var _talking: bool = false


func _ready() -> void:
	_home_yaw = model.global_rotation.y
	area.prompt = "Talk to %s" % display_name
	area.used.connect(_on_used)
	Events.dialogue_finished.connect(_on_finished)
	QuestLog.quest_started.connect(func(_q: QuestState) -> void: _refresh())
	QuestLog.quest_changed.connect(func(_q: QuestState) -> void: _refresh())
	_refresh()


func _refresh() -> void:
	if QuestLog.step_of(quest_id) in objective_steps:
		add_to_group(&"objective")
	elif is_in_group(&"objective"):
		remove_from_group(&"objective")


func _process(delta: float) -> void:
	var yaw := _home_yaw
	if is_instance_valid(_look):
		var to := _look.global_position - global_position
		yaw = atan2(to.x, to.z)
	model.global_rotation.y = lerp_angle(model.global_rotation.y, yaw, 1.0 - exp(-5.0 * delta))


func _on_used(player: Player) -> void:
	for rule in rules:
		if rule.matches():
			_look = player
			_talking = true
			model.play(&"talk")
			if rule.starts_quest:
				QuestLog.start(rule.quest_id)
			Events.dialogue_requested.emit(rule.dialogue, self)
			return


func _on_finished(_id: StringName) -> void:
	if not _talking:
		return
	_talking = false
	_look = null
	model.locomote()
	Events.talked_to.emit(npc_id)
	Game.save()
