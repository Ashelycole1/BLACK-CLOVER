extends Node
## Global signal bus. Gameplay systems announce facts here; listeners decide what they mean.

signal talked_to(npc_id: StringName)
signal item_collected(item_id: StringName, unique_id: StringName)
signal enemy_defeated(kind: StringName, unique_id: StringName)
signal object_used(object_id: StringName)
signal bell_rung(origin: Vector3)

signal dialogue_requested(dialogue: DialogueData, speaker: Node3D)
signal dialogue_finished(dialogue_id: StringName)
signal prompt_changed(text: String)
signal toast(text: String)

signal player_spawned(player: Player)
signal player_died
signal player_respawned
signal region_ready(region: Region)
signal camera_shake(strength: float)
signal hit_landed(position: Vector3, heavy: bool)
