class_name State
extends Node
## Base class for actor states. [member time] counts seconds since [method enter].

var machine: StateMachine
var time: float = 0.0


func bind(_actor: Node3D) -> void:
	pass


func enter(_args: Dictionary) -> void:
	pass


func exit() -> void:
	pass


func tick(_delta: float) -> void:
	pass
