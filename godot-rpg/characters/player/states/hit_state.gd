class_name PlayerHitState
extends State

var player: Player


func bind(actor: Node3D) -> void:
	player = actor as Player


const RECOVERY := 0.42
const GRACE := 0.7
var _push: Vector3


func enter(args: Dictionary) -> void:
	var info: HitInfo = args["info"]
	player.model.play(&"hit")
	_push = Vector3.ZERO
	if info.source:
		_push = player.global_position - info.source.global_position
		_push.y = 0.0
		_push = _push.normalized() * info.knockback
		player.model.rotation.y = atan2(-_push.x, -_push.z)
	# a short grace period stops several foes from chaining hits
	player.health.invulnerable = true
	get_tree().create_timer(GRACE, false, true).timeout.connect(_end_grace)


func tick(delta: float) -> void:
	player.steer(_push * maxf(0.0, 1.0 - time / 0.25), delta, 90.0)
	if time >= RECOVERY:
		machine.change(&"move")


func _end_grace() -> void:
	if not machine.is_in(&"dodge") and not machine.is_in(&"busy"):
		player.health.invulnerable = false
