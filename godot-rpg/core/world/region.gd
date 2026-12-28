class_name Region
extends Node3D
## Root of every region scene. Named Marker3D children under "Markers" are spawn and quest points.

@export var data: RegionData
@export var default_spawn: StringName = &"spawn"
@export_range(-360, 360) var spawn_yaw_degrees: float = 90.0
## Checkpoints, nearest one wins after a defeat.
@export var respawns: Array[StringName] = [&"spawn"]


func marker(id: StringName) -> Vector3:
	var node := get_node_or_null("Markers/%s" % id) as Marker3D
	if node == null:
		push_error("Region %s has no marker %s" % [name, id])
		return Vector3.ZERO
	return node.global_position


func nearest_respawn(from: Vector3) -> Vector3:
	var best := marker(default_spawn)
	for id in respawns:
		var p := marker(id)
		if p.distance_to(from) < best.distance_to(from):
			best = p
	return best
