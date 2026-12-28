class_name Gauge
extends Node
## A spendable meter: stamina regenerates after a pause, resonance only grows from landed hits.

signal changed(current: float, maximum: float)
signal refused

@export var maximum: float = 100.0
@export var start_full: bool = true
@export var regen_per_second: float = 0.0
@export var regen_delay: float = 0.6

var current: float
var _wait: float = 0.0


func _ready() -> void:
	current = maximum if start_full else 0.0


func _physics_process(delta: float) -> void:
	tick(delta)


func tick(delta: float) -> void:
	if regen_per_second <= 0.0 or current >= maximum:
		return
	if _wait > 0.0:
		_wait -= delta
		return
	add(regen_per_second * delta)


func can_spend(cost: float) -> bool:
	return current >= cost


func spend(cost: float) -> bool:
	if not can_spend(cost):
		refused.emit()
		return false
	current -= cost
	_wait = regen_delay
	changed.emit(current, maximum)
	return true


func add(amount: float) -> void:
	current = clampf(current + amount, 0.0, maximum)
	changed.emit(current, maximum)
