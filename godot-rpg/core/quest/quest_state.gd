class_name QuestState
extends RefCounted
## Runtime progress for one quest. Pure logic, no scene access, so it is easy to test and save.
## Collecting or defeating early still counts: tallies are kept for every step and applied when its turn comes.
## Talking and using only count while their step is current.

var data: QuestData
var step_index: int = 0
var tally: Dictionary[StringName, int] = {}


func _init(quest: QuestData = null) -> void:
	data = quest


func is_complete() -> bool:
	return step_index >= data.steps.size()


func current_step() -> QuestStep:
	return null if is_complete() else data.steps[step_index]


func step_id() -> StringName:
	return &"done" if is_complete() else current_step().id


func progress_of(step: QuestStep) -> int:
	return mini(tally.get(step.id, 0), step.count)


## Record something that happened. Returns true when progress visibly changed.
func notify(kind: QuestStep.Kind, target: StringName) -> bool:
	if is_complete():
		return false
	var changed := false
	for i in range(step_index, data.steps.size()):
		var step := data.steps[i]
		if step.kind != kind or step.target != target:
			continue
		if i != step_index and (kind == QuestStep.Kind.TALK or kind == QuestStep.Kind.USE):
			continue
		if tally.get(step.id, 0) < step.count:
			tally[step.id] = tally.get(step.id, 0) + 1
			changed = true
			break
	_advance()
	return changed


func _advance() -> void:
	while not is_complete() and tally.get(current_step().id, 0) >= current_step().count:
		step_index += 1


func to_dict() -> Dictionary:
	var plain := {}
	for key: StringName in tally:
		plain[String(key)] = tally[key]
	return {"id": String(data.id), "step": String(step_id()), "tally": plain}


func from_dict(d: Dictionary) -> void:
	tally.clear()
	var saved: Dictionary = d.get("tally", {})
	for key: String in saved:
		tally[StringName(key)] = int(saved[key])
	# the step is stored by id, so inserting new steps later does not corrupt old saves
	step_index = data.steps.size() if d.get("step", "") == "done" else 0
	for i in data.steps.size():
		if String(data.steps[i].id) == d.get("step", ""):
			step_index = i
	_advance()
