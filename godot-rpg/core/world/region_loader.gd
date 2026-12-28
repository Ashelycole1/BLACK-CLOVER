class_name RegionLoader
extends Node
## Streams one region scene in the background and swaps it under [member holder].

signal progressed(ratio: float)

const CATALOGUE := "res://data/regions/%s.tres"

@export var holder: Node3D

var current: Region


static func find(id: StringName) -> RegionData:
	var path := CATALOGUE % id
	return load(path) as RegionData if ResourceLoader.exists(path) else null


func load_region(id: StringName) -> Region:
	var data := find(id)
	if data == null:
		push_error("Unknown region %s" % id)
		return null
	if current:
		current.queue_free()
		await current.tree_exited
		current = null
	ResourceLoader.load_threaded_request(data.scene_path)
	var ratio: Array = []
	while ResourceLoader.load_threaded_get_status(data.scene_path, ratio) == ResourceLoader.THREAD_LOAD_IN_PROGRESS:
		progressed.emit(ratio[0])
		await get_tree().process_frame
	var packed := ResourceLoader.load_threaded_get(data.scene_path) as PackedScene
	if packed == null:
		push_error("Region scene failed to load: %s" % data.scene_path)
		return null
	current = packed.instantiate() as Region
	holder.add_child(current)
	progressed.emit(1.0)
	return current
