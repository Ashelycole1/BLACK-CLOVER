class_name OutlineMaterial
extends RefCounted
## One shared ink material for every character.

static var _shared: ShaderMaterial


static func get_shared() -> ShaderMaterial:
	if _shared == null:
		_shared = load("res://materials/outline.tres") as ShaderMaterial
	return _shared
