extends TestCase


func before_each() -> void:
	SaveGame.erase()
	Game.reset()


func after_each() -> void:
	SaveGame.erase()
	Game.reset()
	Mood.set_hush(1.0)


func test_round_trip() -> void:
	QuestLog.start(&"quiet_bell")
	Events.talked_to.emit(&"bram")
	Events.item_collected.emit(&"bell_pin", &"pin_yard")
	Game.set_flag(&"pin_yard")
	Game.play_time = 12.5
	var snap := Game.snapshot()
	snap["player"] = {"x": 1.5, "y": 2.0, "z": -3.25, "yaw": 0.5, "health": 61.0, "resonance": 20.0}
	check(SaveGame.write(snap), "write succeeds")
	Game.reset()
	check(not Game.has_flag(&"pin_yard"), "reset clears flags")
	Game.restore(SaveGame.read())
	equal(QuestLog.step_of(&"quiet_bell"), &"pins", "quest step")
	var q := QuestLog.get_state(&"quiet_bell")
	equal(q.progress_of(q.current_step()), 1, "pin count")
	check(Game.has_flag(&"pin_yard"), "flag")
	equal(Game.play_time, 12.5, "play time")
	equal(Game.pending_player.get("z"), -3.25, "player position")


func test_bell_state_survives() -> void:
	Game.set_flag(&"bell_rung")
	SaveGame.write(Game.snapshot())
	Mood.set_hush(1.0)
	Game.restore(SaveGame.read())
	equal(Mood.hush, 0.0, "valley stays awake")


func test_version_1_is_upgraded() -> void:
	var data := SaveCodec.decode('{"version":1,"region":"tarnhollow","collected":["pin_jetty"],"quests":[]}')
	equal(data.get("version"), SaveCodec.VERSION, "version")
	equal(data.get("flags"), ["pin_jetty"], "collected moved to flags")
	check(not data.has("collected"), "old key removed")


func test_bad_files_are_rejected() -> void:
	equal(SaveCodec.decode("{not json"), {}, "damaged text")
	equal(SaveCodec.decode("[1,2]"), {}, "wrong shape")
	equal(SaveCodec.decode('{"version":999}'), {}, "newer version")
	equal(SaveCodec.decode("{}"), {}, "no version")


func test_backup_is_used_when_main_file_is_damaged() -> void:
	SaveGame.write({"play_time": 1.0})
	SaveGame.write({"play_time": 2.0})
	var f := FileAccess.open(SaveGame.path, FileAccess.WRITE)
	f.store_string("{broken")
	f.close()
	equal(SaveGame.read().get("play_time"), 1.0, "falls back to backup")
