extends RefCounted
## Turns layout.json (written by tools/blender/kits/layout.py) into kit scenes and the Tarnhollow region.

const L := preload("res://tools/godot/build_lib.gd")
const ENV := "res://assets/environment/"
const HERE := "res://world/regions/tarnhollow/"
const FOLDERS := {"buildings": ["house_round", "house_double", "house_long", "house_tower", "house_small", "bell_tower", "great_bell", "foundry", "bridge"],
	"foliage": ["grass_tuft", "flower_tuft", "reeds", "willow_a", "willow_b", "bush"]}
## Simple shapes for small props: [kind of shape, sizes...]. Anything not listed is walk-through.
const SOLID := {"lamp_post": ["cyl", 0.16, 3.0], "chime_pole": ["cyl", 0.16, 3.4], "barrel": ["cyl", 0.42, 1.0], "crate": ["box", 0.9, 0.9, 0.9], "mould_stack": ["cyl", 0.85, 1.3],
	"standing_stone_a": ["box", 1.3, 4.0, 0.8], "standing_stone_b": ["box", 1.2, 3.0, 0.8], "standing_stone_c": ["box", 1.6, 1.4, 1.0], "signpost": ["cyl", 0.14, 2.2],
	"fence": ["box", 2.4, 1.1, 0.2], "willow_a": ["cyl", 0.5, 4.0], "willow_b": ["cyl", 0.5, 4.0], "rowboat": ["box", 1.3, 0.8, 3.2]}
## Slim or tall props that fade when the camera is right beside them.
const FADES := ["standing_stone_a", "standing_stone_b", "standing_stone_c", "lamp_post", "chime_pole", "signpost"]
const CELL := {"grass_tuft": 26.0, "reeds": 44.0, "bush": 60.0}
const RANGE := {"grass_tuft": 46.0, "flower_tuft": 50.0}

var layout: Dictionary


func run() -> void:
	layout = JSON.parse_string(FileAccess.get_file_as_string(ENV + "tarnhollow/layout.json"))
	for kind in ["house_round", "house_double", "house_long", "house_tower", "house_small", "foundry", "bridge", "jetty"]:
		_kit(kind)
	_tower()
	_props()
	_region()


func _glb(kind: String) -> String:
	for folder: String in FOLDERS:
		if kind in FOLDERS[folder]:
			return ENV + folder + "/" + kind + ".glb"
	return ENV + "props/" + kind + ".glb"


func _trimesh(mesh: Mesh, name_: String) -> Shape3D:
	var path := "res://world/kit/shapes/%s.res" % name_
	ResourceSaver.save(mesh.create_trimesh_shape(), path, ResourceSaver.FLAG_COMPRESS)
	return load(path) as Shape3D


func _kit(kind: String) -> void:
	var body := StaticBody3D.new()
	body.name = kind.to_pascal_case()
	L.add(body, L.instance(_glb(kind)), "Mesh")
	L.add(body, L.collider(_trimesh(L.mesh_of(_glb(kind)), kind)), "Shape")
	L.save(body, "res://world/kit/%s.tscn" % kind)


func _tower() -> void:
	var body := StaticBody3D.new()
	body.name = "BellTower"
	L.add(body, L.instance(_glb("bell_tower")), "Mesh")
	# a shallow cone lets the plinth be climbed from any side
	var points := PackedVector3Array()
	for i in 20:
		var a := TAU * i / 20
		for ring: Vector2 in [Vector2(6.1, -0.35), Vector2(4.15, 0.46)]:
			points.append(Vector3(cos(a) * ring.x, ring.y, sin(a) * ring.x))
	var cone := ConvexPolygonShape3D.new()
	cone.points = points
	L.add(body, L.collider(cone), "Plinth")
	for i in 4:
		var c := Vector2(-1 if i in [0, 3] else 1, -1 if i < 2 else 1) * 2.7
		L.add(body, L.collider(L.box(Vector3(0.7, 5.0, 0.7)), Vector3(c.x, 2.5, c.y)), "Leg%d" % (i + 1))
	var bell := L.add(body, L.scripted(Node3D.new(), "res://world/props/great_bell.gd"), "GreatBell") as Node3D
	var pivot := L.add(bell, Node3D.new(), "Pivot") as Node3D
	pivot.position.y = 6.6
	L.add(pivot, L.instance(_glb("great_bell")), "Bell")
	var it := L.add(bell, L.scripted(Area3D.new(), "res://world/props/interactable.gd"), "Interactable") as Area3D
	it.set("prompt", "Ring the great bell")
	it.set("enabled", false)
	it.position.y = 1.2
	L.add(it, L.collider(L.sphere(2.2)), "Shape")
	L.save(body, "res://world/kit/bell_tower.tscn")


func _props() -> void:
	var ring := L.scripted(MeshInstance3D.new(), "res://world/props/resonance_ring.gd") as MeshInstance3D
	ring.name = "ResonanceRing"
	var plane := PlaneMesh.new()
	plane.size = Vector2(2, 2)
	plane.material = load("res://materials/ring.tres")
	ring.mesh = plane
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	L.save(ring, "res://world/props/resonance_ring.tscn")

	var pin := L.scripted(Node3D.new(), "res://world/props/pickup.gd") as Node3D
	pin.name = "BellPin"
	var visual := L.add(pin, Node3D.new(), "Visual") as Node3D
	visual.position.y = 0.55
	var mesh := L.add(visual, L.instance(_glb("bell_pin")), "Mesh") as Node3D
	mesh.scale = Vector3.ONE * 1.5
	var it := L.add(pin, L.scripted(Area3D.new(), "res://world/props/interactable.gd"), "Interactable")
	it.set("prompt", "Take the bell pin")
	L.add(it, L.collider(L.sphere(1.0), Vector3(0, 0.6, 0)), "Shape")
	L.save(pin, "res://world/props/bell_pin.tscn")


func _place(item: Dictionary) -> Transform3D:
	var s := float(item.s)
	var b := Basis(Vector3.UP, deg_to_rad(float(item.yaw)))
	if item.has("pitch"):
		b = b * Basis(Vector3.BACK, deg_to_rad(float(item.pitch)))
	return Transform3D(b.scaled_local(Vector3(s, s, s)), Vector3(item.x, item.y, item.z))


func _multimesh(kind: String, xf: Array[Transform3D], label: String, parent: Node) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = L.mesh_of(_glb(kind))
	mm.instance_count = xf.size()
	# keep instances near a local origin so per-chunk culling works
	var mid := Vector3.ZERO
	for t in xf:
		mid += t.origin / xf.size()
	for i in xf.size():
		mm.set_instance_transform(i, Transform3D(xf[i].basis, xf[i].origin - mid))
	var path := HERE + "data/%s.res" % label.to_snake_case()
	ResourceSaver.save(mm, path, ResourceSaver.FLAG_COMPRESS)
	var node := L.add(parent, MultiMeshInstance3D.new(), label) as MultiMeshInstance3D
	node.multimesh = load(path)
	node.position = mid
	if kind in FADES:
		node.material_override = load("res://materials/kit_fade.tres")
	if kind in FOLDERS.foliage and not kind.begins_with("willow"):
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if RANGE.has(kind):
		node.visibility_range_end = RANGE[kind]
		node.visibility_range_end_margin = 4.0


func _region() -> void:
	var root := L.scripted(Node3D.new(), "res://core/world/region.gd") as Node3D
	root.name = "Tarnhollow"
	root.set("data", load("res://data/regions/tarnhollow.tres"))
	var respawns: Array[StringName] = [&"spawn", &"respawn_stones"]
	root.set("respawns", respawns)
	_light(root)
	_ground(root)
	var buildings := L.add(root, Node3D.new(), "Buildings")
	var props := L.add(root, Node3D.new(), "Props")
	var solids := L.add(root, StaticBody3D.new(), "PropColliders")
	var groups := {}
	var count := {}
	for item: Dictionary in layout["items"]:
		var kind: String = item.kind
		count[kind] = count.get(kind, 0) + 1
		var xf := _place(item)
		if ResourceLoader.exists("res://world/kit/%s.tscn" % kind):
			var b := L.add(buildings, L.instance("res://world/kit/%s.tscn" % kind), kind.to_pascal_case() + ("" if count[kind] == 1 else str(count[kind]))) as Node3D
			b.transform = xf
			continue
		if not groups.has(kind):
			var empty: Array[Transform3D] = []
			groups[kind] = empty
		(groups[kind] as Array[Transform3D]).append(xf)
		if SOLID.has(kind):
			var d: Array = SOLID[kind]
			var shape: Shape3D = L.cylinder(d[1] * item.s, d[2]) if d[0] == "cyl" else L.box(Vector3(d[1], d[2], d[3]) * float(item.s))
			var h: float = d[2]
			L.add(solids, L.collider(shape, xf.origin + Vector3.UP * h * 0.5, deg_to_rad(float(item.yaw))), "%s%d" % [kind.to_pascal_case(), count[kind]])
	for kind: String in groups:
		_multimesh(kind, groups[kind], kind.to_pascal_case() + "s", props)
	_scatter(root)
	_bounds(root)
	_story(root)
	L.save(root, HERE + "tarnhollow.tscn")


func _light(root: Node) -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	sky.sky_material = load("res://materials/sky.tres")
	sky.radiance_size = Sky.RADIANCE_SIZE_32
	sky.process_mode = Sky.PROCESS_MODE_QUALITY
	env.sky = sky
	# shaders add their own two-tone ambient; keep the engine's off
	env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	env.fog_sky_affect = 0.0
	env.fog_sun_scatter = 0.12
	var we := L.add(root, WorldEnvironment.new(), "WorldEnvironment") as WorldEnvironment
	we.environment = env
	var sun := L.add(root, DirectionalLight3D.new(), "Sun") as DirectionalLight3D
	var s := layout["sun"] as Array
	var to_sun := Vector3(s[0], s[1], s[2]).normalized()
	sun.transform = Transform3D(Basis.looking_at(-to_sun), Vector3(0, 30, 0))
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 32.0
	sun.shadow_opacity = 0.55
	sun.shadow_bias = 0.06


func _ground(root: Node) -> void:
	var ground := L.add(root, StaticBody3D.new(), "Ground")
	L.add(ground, L.instance(ENV + "tarnhollow/terrain.glb"), "Terrain")
	L.add(ground, L.collider(_trimesh(L.mesh_of(ENV + "tarnhollow/terrain.glb"), "tarnhollow_terrain")), "Shape")
	L.add(root, L.instance(ENV + "tarnhollow/vista.glb"), "Vista")
	var water := L.add(root, L.quad(Vector2(360, 360), "water", true), "Water") as MeshInstance3D
	water.material_override = load("res://materials/water.tres")
	var atmo := L.add(root, L.scripted(Node.new(), "res://core/world/region_atmosphere.gd"), "Atmosphere")
	atmo.set("world", root.get_node("WorldEnvironment"))
	atmo.set("sun", root.get_node("Sun"))
	atmo.set("water", water)
	var mist := L.add(root, Node3D.new(), "Mist")
	for m: Array in [[-38, 1.8, -8, 70, 90, 7], [-36, 1.6, 26, 84, 60, 6], [18, 2.4, 0, 20, 44, 5], [38, 3.4, 30, -28, 46, 6]]:
		var sheet := L.add(mist, L.quad(Vector2(m[4], m[5]), "mist", false), "Sheet%d" % (mist.get_child_count() + 1)) as MeshInstance3D
		sheet.position = Vector3(m[0], m[1], m[2])
		sheet.rotation.y = deg_to_rad(m[3])
	var kiln := L.add(root, OmniLight3D.new(), "KilnGlow") as OmniLight3D
	kiln.light_color = Color(1.0, 0.52, 0.2)
	kiln.light_energy = 1.6
	kiln.omni_range = 6.5
	kiln.position = Vector3(11.8, 2.8, -5.0)


func _scatter(root: Node) -> void:
	var parent := L.add(root, Node3D.new(), "Scatter")
	var data := layout["scatter"] as Dictionary
	for kind: String in data:
		var cells := {}
		var size: float = CELL.get(kind, 1000.0)
		for p: Array in data[kind]:
			var key := Vector2i(floori(float(p[0]) / size), floori(float(p[2]) / size))
			if not cells.has(key):
				var empty: Array[Transform3D] = []
				cells[key] = empty
			var s: float = p[4]
			(cells[key] as Array[Transform3D]).append(Transform3D(Basis(Vector3.UP, deg_to_rad(p[3])).scaled(Vector3(s, s, s)), Vector3(p[0], p[1], p[2])))
		var i := 0
		for key: Vector2i in cells:
			i += 1
			_multimesh(kind, cells[key], "%s%02d" % [kind.to_pascal_case(), i], parent)


func _bounds(root: Node) -> void:
	var body := L.add(root, StaticBody3D.new(), "Bounds") as StaticBody3D
	body.collision_layer = 32
	body.collision_mask = 0
	var pts := layout["bounds"] as Array
	for i in pts.size():
		var a := Vector3(pts[i][0], 0, pts[i][1])
		var n: Array = pts[(i + 1) % pts.size()]
		var b := Vector3(n[0], 0, n[1])
		var yaw := atan2(b.x - a.x, b.z - a.z)
		L.add(body, L.collider(L.box(Vector3(0.4, 16, a.distance_to(b) + 0.3)), (a + b) * 0.5 + Vector3.UP * 5, yaw), "Wall%02d" % (i + 1))


func _story(root: Node) -> void:
	var marks := layout["markers"] as Dictionary
	var markers := L.add(root, Node3D.new(), "Markers")
	for id: String in marks:
		var m := L.add(markers, Marker3D.new(), id) as Marker3D
		m.position = _v(marks[id])
	var actors := L.add(root, Node3D.new(), "Actors")
	var bram := L.add(actors, L.instance("res://characters/npc/bram.tscn"), "Bram") as Node3D
	bram.position = _v(marks["bram"])
	bram.rotation.y = deg_to_rad(-65)
	for id: String in ["pin_jetty", "pin_tower", "pin_yard"]:
		var pin := L.add(actors, L.instance("res://world/props/bell_pin.tscn"), id.to_pascal_case()) as Node3D
		pin.position = _v(marks[id])
		pin.set("unique_id", StringName(id))
	for id: String in ["hush_a", "hush_b", "hush_c"]:
		var sp := L.add(actors, L.scripted(Marker3D.new(), "res://characters/enemies/enemy_spawner.gd"), id.to_pascal_case()) as Marker3D
		sp.position = _v(marks[id]) + Vector3.UP * 0.05
		sp.set("scene", load("res://characters/enemies/hushling.tscn"))
		sp.set("unique_id", StringName(id))


func _v(a: Array) -> Vector3:
	return Vector3(a[0], a[1], a[2])
