class_name Vitals
extends Control
## Health and stamina bars beside a bell-shaped Resonance gauge whose rings light as it fills.

var _health: float = 1.0
var _health_lag: float = 1.0
var _stamina: float = 1.0
var _resonance: float = 0.0
var _ready_at: float = 0.4
var _refuse: float = 0.0
var _pulse: float = 0.0


func bind(player: Player) -> void:
	_ready_at = player.skill.resonance_cost / player.resonance.maximum
	player.health.changed.connect(func(c: float, m: float) -> void: _health = c / m)
	player.stamina.changed.connect(func(c: float, m: float) -> void: _stamina = c / m)
	player.resonance.changed.connect(func(c: float, m: float) -> void: _resonance = c / m)
	player.stamina.refused.connect(func() -> void: _refuse = 1.0)
	_health = player.health.current / player.health.maximum
	_resonance = player.resonance.current / player.resonance.maximum


func _process(delta: float) -> void:
	_health_lag = move_toward(_health_lag, _health, delta * 0.45)
	_refuse = maxf(0.0, _refuse - delta * 3.0)
	_pulse += delta
	queue_redraw()


func _draw() -> void:
	var c := Vector2(54, 54)
	draw_circle(c, 48, Color(UiKit.INK, 0.78))
	var full := _resonance >= _ready_at
	var glow := 0.75 + 0.25 * sin(_pulse * 4.0) if full else 0.55
	for i in 3:
		var r := 30.0 + i * 7.0
		draw_arc(c, r, 0, TAU, 40, Color(UiKit.PAPER, 0.14), 3.0, true)
		var part := clampf(_resonance * 3.0 - i, 0.0, 1.0)
		if part > 0.0:
			draw_arc(c, r, -PI / 2, -PI / 2 + TAU * part, 40, Color(UiKit.AMBER, glow), 3.5, true)
	draw_colored_polygon(UiKit.bell_points(c, 34), UiKit.AMBER if full else UiKit.BRONZE)
	draw_circle(c + Vector2(0, 19), 4.0, UiKit.PAPER)
	_bar(Rect2(112, 30, 270, 16), _health, _health_lag, UiKit.EMBER)
	_bar(Rect2(112, 54, 210, 9), _stamina, _stamina, UiKit.VERDIGRIS.lerp(UiKit.EMBER, _refuse))


func _bar(r: Rect2, value: float, lag: float, tint: Color) -> void:
	var slant := r.size.y * 0.5
	var shape := func(length: float, grow: float) -> PackedVector2Array:
		var w := maxf(length, slant + 1.0)   # shorter than its own slant, the shape would cross itself
		return PackedVector2Array([r.position + Vector2(-grow, -grow), r.position + Vector2(w + grow, -grow), r.position + Vector2(w + grow - slant, r.size.y + grow), r.position + Vector2(-grow, r.size.y + grow)])
	draw_colored_polygon(shape.call(r.size.x, 3.0), Color(UiKit.INK, 0.78))
	if lag > 0.01:
		draw_colored_polygon(shape.call(r.size.x * lag, 0.0), Color(UiKit.PAPER, 0.65))
	if value > 0.01:
		draw_colored_polygon(shape.call(r.size.x * value, 0.0), tint)
