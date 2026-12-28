class_name PlayerMoveState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player


func enter(_args: Dictionary) -> void:
	player.combo_step = 0
	player.model.locomote()


func tick(delta: float) -> void:
	var wish := player.wish_direction()
	player.steer(wish * player.run_speed, delta)
	player.face(wish, delta)
	player.model.set_speed(Vector2(player.velocity.x, player.velocity.z).length(), delta)
	player.footsteps(delta)
	if player.model.clip == &"land" and (time > 0.26 or wish.length() > 0.3):
		player.model.locomote()
	if player.try_actions():
		return
	if not player.can_jump():
		machine.change(&"air", {"jumped": false})
