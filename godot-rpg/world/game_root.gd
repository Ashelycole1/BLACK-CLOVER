class_name GameRoot
extends Node3D
## Wires a play session together: region, player, camera and interface.

@onready var loader: RegionLoader = $RegionLoader
@onready var player: Player = $Player
@onready var camera: PlayerCamera = $PlayerCamera
@onready var veil: LoadingVeil = $LoadingVeil

var region: Region


func _ready() -> void:
	player.process_mode = Node.PROCESS_MODE_DISABLED
	await _enter(Game.region_id)
	player.from_dict(Game.pending_player)
	Game.pending_player = {}
	Game.player = player
	camera.follow(player)
	player.process_mode = Node.PROCESS_MODE_INHERIT
	Events.player_spawned.emit(player)
	Events.player_died.connect(_on_player_died)
	Events.enemy_defeated.connect(func(_k: StringName, _u: StringName) -> void: Game.save.call_deferred())
	Events.item_collected.connect(func(_i: StringName, _u: StringName) -> void: Game.save.call_deferred())
	Events.object_used.connect(func(_i: StringName) -> void: Game.save.call_deferred())
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	veil.lift(region.data)


## Swap to another region at one of its markers. Used by road exits as the world grows.
func travel(id: StringName, spawn: StringName) -> void:
	player.process_mode = Node.PROCESS_MODE_DISABLED
	veil.drop()
	await _enter(id, spawn)
	camera.snap()
	player.process_mode = Node.PROCESS_MODE_INHERIT
	veil.lift(region.data)
	Game.save()


func _enter(id: StringName, spawn: StringName = &"") -> void:
	region = await loader.load_region(id)
	Game.region_id = id
	player.global_position = region.marker(spawn if spawn else region.default_spawn) + Vector3.UP * 0.1
	player.model.rotation.y = deg_to_rad(region.spawn_yaw_degrees)
	Sfx.ambience(region.data.ambience)
	Events.region_ready.emit(region)


func _on_player_died() -> void:
	await get_tree().create_timer(2.6).timeout
	veil.drop(0.5)
	await get_tree().create_timer(0.7).timeout
	respawn()


## Defeat costs position and foes' wounds, never quest progress.
func respawn() -> void:
	player.revive(region.nearest_respawn(player.global_position) + Vector3.UP * 0.1, deg_to_rad(region.spawn_yaw_degrees))
	camera.snap()
	Events.player_respawned.emit()
	veil.lift(null)


func _exit_tree() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
