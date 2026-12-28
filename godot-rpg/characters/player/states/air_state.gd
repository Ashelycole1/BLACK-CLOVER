class_name PlayerAirState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player


func enter(args: Dictionary) -> void:
	player.model.play(&"jump" if args.get("jumped", false) else &"fall")


func tick(delta: float) -> void:
	var wish := player.wish_direction()
	player.steer(wish * player.run_speed, delta, player.acceleration * 0.45)
	player.face(wish, delta, 6.0)
	if player.model.clip == &"jump" and time > 0.32:
		player.model.play(&"fall")
	if player.is_on_floor() and time > 0.08:
		Sfx.play(&"step", player.global_position, -8.0, 0.8)
		machine.change(&"move")
		player.model.play(&"land")
