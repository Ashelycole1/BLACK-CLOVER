class_name WorldMarkers
extends Control
## Screen-space guides: the nearest objective, and the lock-on reticle with the foe's health.

var player: Player


func _process(_delta: float) -> void:
	queue_redraw()


func _draw() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null or player == null or player.machine.is_in(&"busy"):
		return
	_draw_lock(cam)
	_draw_objective(cam)


func _draw_lock(cam: Camera3D) -> void:
	var foe := player.lock_on.target as Enemy
	if foe == null or not is_instance_valid(foe):
		return
	var world := foe.global_position + Vector3.UP * 1.25
	if cam.is_position_behind(world):
		return
	var p := cam.unproject_position(world)
	for i in 4:
		var a := i * PI / 2 + PI / 4
		draw_arc(p, 24, a - 0.45, a + 0.45, 8, UiKit.AMBER, 2.5, true)
	var ratio := foe.health.current / foe.health.maximum
	var top := cam.unproject_position(foe.global_position + Vector3.UP * 2.6)
	draw_rect(Rect2(top + Vector2(-37, -3), Vector2(74, 8)), Color(UiKit.INK, 0.8))
	draw_rect(Rect2(top + Vector2(-35, -1), Vector2(70 * ratio, 4)), UiKit.PAPER)


func _draw_objective(cam: Camera3D) -> void:
	var best: Node3D = null
	var best_d := INF
	for node in get_tree().get_nodes_in_group(&"objective"):
		var n := node as Node3D
		var d := n.global_position.distance_to(player.global_position)
		if d < best_d:
			best = n
			best_d = d
	if best == null or best_d < 4.5:
		return
	var world := best.global_position + Vector3.UP * 2.5
	var size_ := get_viewport_rect().size
	var p := cam.unproject_position(world)
	if cam.is_position_behind(world):
		p = Vector2(size_.x - p.x, size_.y)
	var edge := 56.0
	var q := Vector2(clampf(p.x, edge, size_.x - edge), clampf(p.y, 96.0, size_.y - 110.0))
	draw_colored_polygon(PackedVector2Array([q + Vector2(0, -15), q + Vector2(12, 0), q + Vector2(0, 15), q + Vector2(-12, 0)]), Color(UiKit.INK, 0.85))
	draw_colored_polygon(PackedVector2Array([q + Vector2(0, -10), q + Vector2(8, 0), q + Vector2(0, 10), q + Vector2(-8, 0)]), UiKit.AMBER)
	var text := "%d m" % roundi(best_d)
	var font := get_theme_default_font()
	var w := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x
	draw_string_outline(font, q + Vector2(-w / 2, 33), text, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, 5, UiKit.INK)
	draw_string(font, q + Vector2(-w / 2, 33), text, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, UiKit.PAPER)
