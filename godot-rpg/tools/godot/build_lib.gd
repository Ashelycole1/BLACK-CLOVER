class_name BuildLib
extends RefCounted
## Helpers shared by the scene generators in this folder. Editor-time only, never used by the game.


## Claims every node we added. Nodes that came with an instanced scene already have an owner and stay untouched.
static func own(node: Node, root: Node) -> void:
	if node.owner == null and node != root:
		node.owner = root
	for c in node.get_children():
		if c.owner == null or c.owner == root:
			own(c, root)


static func save(root: Node, path: String) -> void:
	for c in root.get_children():
		own(c, root)
	var packed := PackedScene.new()
	var err := packed.pack(root)
	if err == OK:
		err = ResourceSaver.save(packed, path)
	print("[scene] %s %s" % [path, "ok" if err == OK else error_string(err)])
	root.free()


static func add(parent: Node, child: Node, name_: String) -> Node:
	child.name = name_
	parent.add_child(child)
	return child


static func instance(path: String) -> Node:
	return (load(path) as PackedScene).instantiate(PackedScene.GEN_EDIT_STATE_INSTANCE)


static func scripted(base: Node, script: String) -> Node:
	base.set_script(load(script))
	return base


static func collider(shape: Shape3D, at: Vector3 = Vector3.ZERO, yaw: float = 0.0) -> CollisionShape3D:
	var c := CollisionShape3D.new()
	c.shape = shape
	c.position = at
	c.rotation.y = yaw
	return c


static func box(size: Vector3) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = size
	return b


static func cylinder(radius: float, height: float) -> CylinderShape3D:
	var b := CylinderShape3D.new()
	b.radius = radius
	b.height = height
	return b


static func capsule(radius: float, height: float) -> CapsuleShape3D:
	var b := CapsuleShape3D.new()
	b.radius = radius
	b.height = height
	return b


static func sphere(radius: float) -> SphereShape3D:
	var b := SphereShape3D.new()
	b.radius = radius
	return b


static func mesh_of(glb: String) -> Mesh:
	var s := (load(glb) as PackedScene).instantiate()
	var mi := s.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D
	var m := mi.mesh
	s.free()
	return m


static func quad(size: Vector2, material: String, flat: bool) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q: PrimitiveMesh
	if flat:
		var p := PlaneMesh.new()
		p.size = size
		q = p
	else:
		var v := QuadMesh.new()
		v.size = size
		q = v
	q.material = load("res://materials/%s.tres" % material)
	mi.mesh = q
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi
