class_name PlayerDodgeState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player

var _dir: Vector3


func enter(_args: Dictionary) -> void:
	_dir = player.wish_direction().normalized()
	if _dir.length_squared() < 0.1:
		_dir = player.forward()
	player.model.rotation.y = atan2(_dir.x, _dir.z)
	player.model.play(&"dodge")
	Sfx.play(&"dash", player.global_position, -8.0)


func exit() -> void:
	player.health.invulnerable = false


func tick(delta: float) -> void:
	var data := player.dodge
	player.health.invulnerable = data.is_invulnerable(time)
	var ease_out := 1.0 - smoothstep(data.move_time * 0.55, data.move_time, time)
	player.steer(_dir * data.speed * ease_out, delta, 120.0)
	if time >= data.cancel_from and player.try_actions():
		return
	if time >= data.duration:
		machine.change(&"move")
