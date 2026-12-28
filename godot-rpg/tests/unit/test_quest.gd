extends TestCase

const Q := &"quiet_bell"


func before_each() -> void:
	Game.reset()


func after_each() -> void:
	Game.reset()


func _finish_pins() -> void:
	for i in 3:
		Events.item_collected.emit(&"bell_pin", &"pin")


func test_full_order() -> void:
	equal(QuestLog.step_of(Q), &"", "not started")
	QuestLog.start(Q)
	equal(QuestLog.step_of(Q), &"accept", "started")
	Events.talked_to.emit(&"bram")
	equal(QuestLog.step_of(Q), &"pins", "after Bram")
	_finish_pins()
	equal(QuestLog.step_of(Q), &"hushlings", "after pins")
	for i in 3:
		Events.enemy_defeated.emit(&"hushling", &"h")
	equal(QuestLog.step_of(Q), &"ring", "after hushlings")
	Events.object_used.emit(&"great_bell")
	equal(QuestLog.step_of(Q), &"return", "after bell")
	Events.talked_to.emit(&"bram")
	equal(QuestLog.step_of(Q), &"done", "finished")
	check(QuestLog.active() == null, "no active quest once finished")


func test_wrong_targets_do_not_count() -> void:
	QuestLog.start(Q)
	Events.talked_to.emit(&"someone_else")
	Events.object_used.emit(&"great_bell")
	equal(QuestLog.step_of(Q), &"accept", "unrelated events ignored")
	Events.talked_to.emit(&"bram")
	Events.item_collected.emit(&"spoon", &"x")
	equal(QuestLog.get_state(Q).progress_of(QuestLog.get_state(Q).current_step()), 0, "wrong item ignored")


func test_bell_cannot_be_rung_early() -> void:
	QuestLog.start(Q)
	Events.talked_to.emit(&"bram")
	Events.object_used.emit(&"great_bell")
	_finish_pins()
	for i in 3:
		Events.enemy_defeated.emit(&"hushling", &"h")
	equal(QuestLog.step_of(Q), &"ring", "an early strike does not count")


func test_hushlings_beaten_early_still_count() -> void:
	QuestLog.start(Q)
	Events.talked_to.emit(&"bram")
	for i in 3:
		Events.enemy_defeated.emit(&"hushling", &"h")
	equal(QuestLog.step_of(Q), &"pins", "still on pins")
	_finish_pins()
	equal(QuestLog.step_of(Q), &"ring", "skips the fight already won")


func test_starting_twice_keeps_progress() -> void:
	QuestLog.start(Q)
	Events.talked_to.emit(&"bram")
	QuestLog.start(Q)
	equal(QuestLog.step_of(Q), &"pins", "second start is ignored")
