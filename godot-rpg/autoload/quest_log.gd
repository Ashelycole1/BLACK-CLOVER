extends Node
## Owns every started quest and feeds it from [Events].

signal quest_started(quest: QuestState)
signal quest_changed(quest: QuestState)
signal quest_completed(quest: QuestState)

const QUEST_DIR := "res://data/quests/%s.tres"

var quests: Dictionary[StringName, QuestState] = {}


func _ready() -> void:
	Events.talked_to.connect(func(id: StringName) -> void: _notify(QuestStep.Kind.TALK, id))
	Events.item_collected.connect(func(id: StringName, _u: StringName) -> void: _notify(QuestStep.Kind.COLLECT, id))
	Events.enemy_defeated.connect(func(kind: StringName, _u: StringName) -> void: _notify(QuestStep.Kind.DEFEAT, kind))
	Events.object_used.connect(func(id: StringName) -> void: _notify(QuestStep.Kind.USE, id))


func start(id: StringName) -> QuestState:
	if quests.has(id):
		return quests[id]
	var state := QuestState.new(load(QUEST_DIR % id) as QuestData)
	quests[id] = state
	quest_started.emit(state)
	return state


func get_state(id: StringName) -> QuestState:
	return quests.get(id)


## Current step id, "done", or "" when the quest has not started.
func step_of(id: StringName) -> StringName:
	var state := get_state(id)
	return &"" if state == null else state.step_id()


func active() -> QuestState:
	for id: StringName in quests:
		if not quests[id].is_complete():
			return quests[id]
	return null


func reset() -> void:
	quests.clear()


func to_array() -> Array:
	return quests.values().map(func(q: QuestState) -> Dictionary: return q.to_dict())


func from_array(list: Array) -> void:
	quests.clear()
	for d: Dictionary in list:
		var path := QUEST_DIR % String(d.get("id", ""))
		if not ResourceLoader.exists(path):
			push_warning("Save refers to unknown quest: %s" % path)
			continue
		var state := QuestState.new(load(path) as QuestData)
		state.from_dict(d)
		quests[state.data.id] = state


func _notify(kind: QuestStep.Kind, target: StringName) -> void:
	for id: StringName in quests:
		var q := quests[id]
		var before := q.step_index
		if q.notify(kind, target) or q.step_index != before:
			quest_changed.emit(q)
			if q.is_complete():
				quest_completed.emit(q)
