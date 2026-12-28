class_name EnemyAttackState
extends State

var enemy: Enemy


func bind(actor: Node3D) -> void:
	enemy = actor as Enemy


## Fraction of the wind-up during which the foe keeps turning toward the player.
const TRACKING := 0.65
var _attack: AttackData


func enter(args: Dictionary) -> void:
	_attack = args["attack"]
	enemy.model.play(_attack.clip)
	enemy.melee.begin()
	Sfx.play(&"hush_windup", enemy.global_position, -3.0, 0.85 if _attack.heavy else 1.0)
	if _attack.telegraph_radius > 0.0:
		var at := enemy.global_position + enemy.model.global_basis.z * _attack.reach.z
		var ring := ResonanceRing.spawn(enemy, at, _attack.telegraph_radius, _attack.hit_start, 0.0, Color(0.55, 0.78, 1.0), true)
		tree_exiting.connect(ring.queue_free)


func exit() -> void:
	enemy.model.set_param(&"charge", 0.0)


func armored() -> bool:
	return _attack.heavy and time > _attack.hit_start * 0.5


func tick(delta: float) -> void:
	var wind := clampf(time / _attack.hit_start, 0.0, 1.0)
	enemy.model.set_param(&"charge", wind * 1.2 if time < _attack.hit_end else 0.0)
	if wind < TRACKING and _attack.telegraph_radius <= 0.0:
		enemy.face(enemy.to_player(), delta, 5.0)
	enemy.steer(enemy.model.global_basis.z * _attack.lunge_speed if _attack.is_lunging(time) else Vector3.ZERO, delta, 60.0)
	if time >= _attack.hit_start and time - delta < _attack.hit_start:
		Sfx.play(&"hush_strike", enemy.global_position, -2.0)
		if _attack.heavy:
			Events.camera_shake.emit(0.25)
			ResonanceRing.spawn(enemy, enemy.global_position + enemy.model.global_basis.z * _attack.reach.z, _attack.radius * 1.4, 0.5, 2.0, Color(0.62, 0.80, 1.0))
	enemy.melee.tick(_attack, time)
	if time >= _attack.duration:
		machine.change(&"chase", {"pause": randf_range(enemy.data.pause_min, enemy.data.pause_max)})
