class_name PlayerBusyState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player

var _look: Node3D
var _clip_time: float

## Talking, picking something up, or striking the great bell: no control, no damage.

func enter(args: Dictionary) -> void:
	_look = args.get("look_at")
	_clip_time = args.get("duration", 0.0)
	player.health.invulnerable = true
	player.lock_on.clear()
	if args.has("clip"):
		player.model.play(args["clip"])
	else:
		player.model.locomote()


func exit() -> void:
	player.health.invulnerable = false


func tick(delta: float) -> void:
	player.steer(Vector3.ZERO, delta)
	player.model.set_speed(0.0, delta)
	if is_instance_valid(_look):
		var to := _look.global_position - player.global_position
		to.y = 0.0
		player.face(to, delta, 8.0)
	if _clip_time > 0.0 and time >= _clip_time:
		machine.change(&"move")
