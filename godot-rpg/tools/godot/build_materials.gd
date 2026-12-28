extends SceneTree
## Writes the shared materials. Run: godot --headless --path . -s tools/godot/build_materials.gd

const T := "res://assets/shared/textures/"


func _init() -> void:
	_make("kit", "toon_env", {"detail": T + "detail_array.png"})
	_make("kit_fade", "toon_env_fade", {"detail": T + "detail_array.png"})
	_make("vista", "toon_env", {"detail": T + "detail_array.png"})
	_make("foliage", "foliage", {"detail": T + "detail_array.png", "strand": T + "willow_strand.png"})
	_make("terrain", "terrain", {"detail": T + "detail_array.png", "noise": T + "noise_rgb.png", "control": "res://assets/environment/tarnhollow/ground_control.png"})
	_make("water", "water", {"noise": T + "noise_rgb.png", "shore_map": "res://assets/environment/tarnhollow/shore_map.png"})
	_make("sky", "sky", {"noise": T + "noise_rgb.png"})
	_make("mist", "mist", {"noise": T + "noise_rgb.png"})
	_make("outline", "outline", {})
	_make("ring", "ring", {})
	_make("spark", "spark", {})
	_make("blob_shadow", "blob_shadow", {})
	_make("trail", "trail", {})
	for who: String in ["maren", "bram", "hushling", "hammer"]:
		var p := {"detail": T + "detail_array.png", "noise": T + "noise_rgb.png"}
		if who in ["maren", "bram"]:
			p["face"] = "res://assets/characters/textures/%s_face.png" % who
		p["hush_resist"] = {"maren": 0.22, "hammer": 0.15, "bram": 0.55, "hushling": 0.9}[who]
		if who == "hushling":
			p["rim_color"] = Color(0.66, 0.80, 0.95)
			p["rim_strength"] = 0.5
			p["exposure"] = 1.5
		_make("char_" + who, "toon_character", p)
	var quad := QuadMesh.new()
	quad.size = Vector2(1.6, 1.6)
	quad.material = load("res://materials/spark.tres")
	ResourceSaver.save(quad, "res://world/props/spark_quad.tres")
	quit()


func _make(name_: String, shader: String, params: Dictionary) -> void:
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/%s.gdshader" % shader)
	for key: String in params:
		var v: Variant = params[key]
		m.set_shader_parameter(key, load(v as String) if v is String else v)
	var err := ResourceSaver.save(m, "res://materials/%s.tres" % name_)
	assert(err == OK)
	print("[material] ", name_)
