extends Node
## godot --headless --path . --fixed-fps 60 res://tests/run_tests.tscn
## Exit code 0 only when every check passes.

const SUITES := ["quest", "save", "combat", "actors", "content"]


func _ready() -> void:
	SaveGame.path = "user://unit_test_save.json"
	var failed := 0
	var total := 0
	for suite: String in SUITES:
		var script := load("res://tests/unit/test_%s.gd" % suite) as GDScript
		if script == null or not script.can_instantiate():
			print("FAIL  %s does not compile" % suite)
			failed += 1
			continue
		for method: Dictionary in script.get_script_method_list():
			var name_: String = method.name
			if not name_.begins_with("test_"):
				continue
			var test := script.new() as TestCase
			test.host = self
			@warning_ignore("redundant_await")
			await test.before_each()
			await test.call(name_)
			@warning_ignore("redundant_await")
			await test.after_each()
			total += 1
			if test.failures.is_empty() and test.checks > 0:
				print("ok    %s.%s (%d checks)" % [suite, name_, test.checks])
			else:
				failed += 1
				print("FAIL  %s.%s: %s" % [suite, name_, "; ".join(test.failures) if test.checks > 0 else "no checks ran"])
	SaveGame.erase()
	print("TESTS %d run, %d failed" % [total, failed])
	get_tree().quit(1 if failed > 0 else 0)
