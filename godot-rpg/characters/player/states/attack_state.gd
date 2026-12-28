class_name PlayerAttackState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player


func enter(_args: Dictionary) -> void:
	var data := player.combo[player.combo_step]
	var aim := player.aim_direction()
	if aim.length_squared() > 0.05:
		player.model.rotation.y = atan2(aim.x, aim.z)
	player.model.play(data.clip)
	player.melee.begin()
	player.trail.restart()
	Sfx.play(&"swing", player.global_position, -7.0, 0.82 if data.heavy else 1.0)


func exit() -> void:
	player.trail.stop()


func tick(delta: float) -> void:
	var data := player.combo[player.combo_step]
	player.steer(player.forward() * data.lunge_speed if data.is_lunging(time) else Vector3.ZERO, delta, 60.0)
	player.trail.active = time > data.hit_start - 0.06 and time < data.hit_end + 0.05
	player.melee.tick(data, time)
	if data.heavy and time >= data.hit_start and time - delta < data.hit_start:
		Events.camera_shake.emit(0.3)
		ResonanceRing.spawn(player, player.global_position + player.forward() * data.reach.z, data.radius * 1.5, 0.4, 1.0)
	if time >= data.cancel_from:
		if player.combo_step < player.combo.size() - 1 and player.consume(&"attack"):
			if player.stamina.spend(player.combo[player.combo_step + 1].stamina_cost):
				player.combo_step += 1
				machine.change(&"attack")
				return
		elif player.consume(&"dodge") and player.stamina.spend(player.dodge.stamina_cost):
			machine.change(&"dodge")
			return
	if time >= data.duration:
		machine.change(&"move")
