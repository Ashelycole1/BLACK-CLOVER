class_name StateMachine
extends Node
## Runs one child [State] at a time. States ask to change by name; the machine owns the swap.

signal state_changed(previous: StringName, next: StringName)

@export var initial: State

var current: State
var _states: Dictionary[StringName, State] = {}


func setup(actor: Node3D) -> void:
	for child in get_children():
		var state := child as State
		if state:
			state.machine = self
			state.bind(actor)
			_states[state.name.to_lower()] = state
	current = initial
	current.enter({})


func change(to: StringName, args: Dictionary = {}) -> void:
	var next: State = _states.get(to)
	assert(next != null, "Unknown state %s" % to)
	var previous := current
	previous.exit()
	current = next
	current.time = 0.0
	current.enter(args)
	state_changed.emit(previous.name.to_lower(), to)


func is_in(state: StringName) -> bool:
	return current != null and current.name.to_lower() == String(state)


func tick(delta: float) -> void:
	current.time += delta
	current.tick(delta)
