class_name RegionData
extends Resource
## Catalogue entry for one region. Add a new .tres here and a scene next to it to add a place to the world.

@export var id: StringName
@export var display_name: String
@export var subtitle: String
@export_file("*.tscn") var scene_path: String
@export var ambience: StringName
## Region ids reachable from here, for the world map and roadmap.
@export var neighbours: Array[StringName] = []
