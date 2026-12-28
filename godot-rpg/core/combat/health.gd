class_name Health
extends Node
## Hit points plus the invulnerability gate every hit must pass.

signal changed(current: float, maximum: float)
signal damaged(info: HitInfo)
signal evaded(info: HitInfo)
signal died

@export var maximum: float = 100.0

var current: float
## Set by states (dodge, hit recovery, dialogue).
var invulnerable: bool = false


func _ready() -> void:
	current = maximum


func is_dead() -> bool:
	return current <= 0.0


## Returns true when damage was applied.
func take_hit(info: HitInfo) -> bool:
	if is_dead():
		return false
	if invulnerable:
		evaded.emit(info)
		return false
	current = maxf(0.0, current - info.damage)
	changed.emit(current, maximum)
	damaged.emit(info)
	if is_dead():
		died.emit()
	return true


func restore(amount: float = INF) -> void:
	current = minf(maximum, current + amount)
	changed.emit(current, maximum)
