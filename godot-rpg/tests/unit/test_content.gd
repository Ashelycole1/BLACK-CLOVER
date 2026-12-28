extends TestCase
## Cross-checks hand-written ids so a typo fails here rather than mid-game.


func test_attack_clips_exist() -> void:
	for pair: Array in [["res://characters/player/maren_model.tscn", ["combo_1", "combo_2", "combo_3", "skill_toll"]], ["res://characters/enemies/hushling_model.tscn", ["hush_rake", "hush_slam"]]]:
		var model := (load(pair[0]) as PackedScene).instantiate()
		var anim := model.get_node("Body/AnimationPlayer") as AnimationPlayer
		for id: String in pair[1]:
			var a := load("res://data/combat/%s.tres" % id) as AttackData
			check(anim.has_animation(a.clip), "%s clip %s" % [id, a.clip])
			check(absf(anim.get_animation(a.clip).length - a.duration) < 0.06, id + " data matches clip length")
		model.free()


func test_region_has_everything_the_quest_needs() -> void:
	var region := (load("res://world/regions/tarnhollow/tarnhollow.tscn") as PackedScene).instantiate()
	var pins := 0
	var foes := 0
	var talkers := 0
	var bells := 0
	for n in region.find_children("*", "", true, false):
		pins += int(n is Pickup)
		foes += int(n is EnemySpawner)
		talkers += int(n is Npc)
		bells += int(n is GreatBell)
	equal([pins, foes, talkers, bells], [3, 3, 1, 1], "pins, foes, talkers, bells")
	for id: String in ["spawn", "respawn_stones"]:
		check(region.has_node("Markers/" + id), "marker " + id)
	region.free()


func test_multimeshes_are_not_empty() -> void:
	for f in DirAccess.get_files_at("res://world/regions/tarnhollow/data"):
		var mm := load("res://world/regions/tarnhollow/data/" + f) as MultiMesh
		check(mm != null and mm.instance_count > 0, f)


func test_dialogue_lines_are_complete() -> void:
	for f in DirAccess.get_files_at("res://data/dialogue"):
		var d := load("res://data/dialogue/" + f) as DialogueData
		check(d.lines.size() > 0 and d.lines.all(func(l: DialogueLine) -> bool: return l.speaker != "" and l.text != ""), f)
