extends Node
## Session state: which region, which one-off things already happened, and moving between screens.

const ROOT_SCENE := "res://world/game_root.tscn"
const TITLE_SCENE := "res://ui/title_screen.tscn"
const FIRST_REGION := &"tarnhollow"

## One-time facts: collected pins, defeated enemies, the bell having been rung.
var flags: Dictionary[StringName, bool] = {}
var region_id: StringName = FIRST_REGION
var play_time: float = 0.0
## Filled when continuing; [GameRoot] consumes it once the region is ready.
var pending_player: Dictionary = {}
var player: Player


func _process(delta: float) -> void:
	if player and not get_tree().paused:
		play_time += delta


func has_flag(id: StringName) -> bool:
	return flags.get(id, false)


func set_flag(id: StringName) -> void:
	flags[id] = true


func new_game() -> void:
	reset()
	Mood.set_hush(1.0)
	get_tree().change_scene_to_file(ROOT_SCENE)


func continue_game() -> bool:
	var data := SaveGame.read()
	if data.is_empty():
		return false
	restore(data)
	get_tree().change_scene_to_file(ROOT_SCENE)
	return true


func to_title() -> void:
	get_tree().paused = false
	Sfx.stop_all()
	player = null
	get_tree().change_scene_to_file(TITLE_SCENE)


func reset() -> void:
	flags.clear()
	QuestLog.reset()
	region_id = FIRST_REGION
	play_time = 0.0
	pending_player = {}


func snapshot() -> Dictionary:
	return {
		"region": String(region_id),
		"play_time": play_time,
		"hush": 0.0 if has_flag(&"bell_rung") else 1.0,
		"flags": flags.keys().map(func(k: StringName) -> String: return String(k)),
		"quests": QuestLog.to_array(),
		"player": player.to_dict() if player else {},
	}


func restore(data: Dictionary) -> void:
	reset()
	region_id = StringName(String(data.get("region", FIRST_REGION)))
	play_time = float(data.get("play_time", 0.0))
	for f: String in data.get("flags", []):
		flags[StringName(f)] = true
	QuestLog.from_array(data.get("quests", []))
	pending_player = data.get("player", {})
	Mood.set_hush(float(data.get("hush", 1.0)))


func save() -> bool:
	if player == null or player.health.is_dead():
		return false
	return SaveGame.write(snapshot())
