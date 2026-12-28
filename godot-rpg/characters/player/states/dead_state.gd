class_name PlayerDeadState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player


func enter(_args: Dictionary) -> void:
	player.model.play(&"death")
	player.lock_on.clear()
	Events.player_died.emit()


func tick(delta: float) -> void:
	player.steer(Vector3.ZERO, delta)
