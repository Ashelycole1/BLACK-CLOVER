@tool
extends EditorScenePostImport
## Swaps Blender's stand-in materials for the project's shared shader materials.

const MATERIALS := {
	"Kit": "res://materials/kit.tres", "Foliage": "res://materials/foliage.tres", "Terrain": "res://materials/terrain.tres", "Vista": "res://materials/vista.tres",
	"Character_maren": "res://materials/char_maren.tres", "Character_bram": "res://materials/char_bram.tres",
	"Character_hushling": "res://materials/char_hushling.tres", "Character_hammer": "res://materials/char_hammer.tres",
}


func _post_import(scene: Node) -> Object:
	_walk(scene)
	return scene


func _walk(node: Node) -> void:
	var mi := node as MeshInstance3D
	if mi:
		for i in mi.mesh.get_surface_count():
			var mat := mi.mesh.surface_get_material(i)
			var path: String = MATERIALS.get(mat.resource_name if mat else "", "")
			if path != "" and ResourceLoader.exists(path):
				mi.mesh.surface_set_material(i, load(path) as Material)
			else:
				push_warning("%s: no project material for %s" % [get_source_file(), mat.resource_name if mat else "none"])
	for child in node.get_children():
		_walk(child)
