class_name PlayerSkillState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player

var _rang: bool

## Toll: Maren knocks the hammer's bell with her gauntlet. A ring of sound strikes everything around her.

func enter(_args: Dictionary) -> void:
	_rang = false
	player.model.play(player.skill.clip)
	player.melee.begin()


func exit() -> void:
	player.health.invulnerable = false


func tick(delta: float) -> void:
	var data := player.skill
	player.steer(Vector3.ZERO, delta, 60.0)
	player.model.set_param(&"charge", 1.4 if time < data.hit_end else 0.2)
	player.health.invulnerable = data.is_active(time)
	if not _rang and time >= data.hit_start:
		_rang = true
		ResonanceRing.spawn(player, player.global_position, data.radius, 0.7, 3.0)
		Sfx.play(&"toll_small", player.global_position, 0.0)
		Events.camera_shake.emit(0.4)
	player.melee.tick(data, time)
	if time >= data.cancel_from and player.try_actions(false):
		return
	if time >= data.duration:
		machine.change(&"move")
