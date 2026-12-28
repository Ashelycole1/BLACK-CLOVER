class_name TestCase
extends RefCounted
## Tiny assertion base. Methods named test_* are run by run_tests.gd; they may await.

var host: Node
var failures: PackedStringArray = []
var checks: int = 0


func check(ok: bool, what: String) -> void:
	checks += 1
	if not ok:
		failures.append(what)


func equal(got: Variant, want: Variant, what: String) -> void:
	check(got == want, "%s: got %s, wanted %s" % [what, got, want])


func before_each() -> void:
	pass


func after_each() -> void:
	pass
