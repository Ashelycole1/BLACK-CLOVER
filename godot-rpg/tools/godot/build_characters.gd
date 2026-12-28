extends RefCounted
## Builds AnimationTrees, character model scenes and the Player, Bram and Hushling actors.

const L := preload("res://tools/godot/build_lib.gd")
const CH := "res://assets/characters/"


func run() -> void:
	_model("maren", "res://characters/player/maren", {0.0: "idle", 1.7: "walk", 5.0: "run"}, ["jump", "fall", "land", "dodge", "attack1", "attack2", "attack3", "skill", "hit", "death", "pickup"], true)
	_model("bram", "res://characters/npc/bram", {0.0: "idle", 1.4: "walk"}, ["talk"], true)
	_model("hushling", "res://characters/enemies/hushling", {0.0: "idle", 1.0: "walk", 3.7: "run"}, ["attack_rake", "attack_slam", "hit", "death"], false)
	_player()
	_bram()
	_hushling()


func _anim(clip: String) -> AnimationNodeAnimation:
	var n := AnimationNodeAnimation.new()
	n.animation = clip
	return n


func _tree(who: String, speeds: Dictionary, actions: Array) -> AnimationNodeBlendTree:
	var root := AnimationNodeBlendTree.new()
	var move := AnimationNodeBlendSpace1D.new()
	move.min_space = 0.0
	move.max_space = speeds.keys().max()
	move.sync = true
	for v: float in speeds:
		move.add_blend_point(_anim(speeds[v]), v, -1, StringName(speeds[v] as String))
	root.add_node(&"move", move, Vector2(0, 0))
	var action := AnimationNodeTransition.new()
	action.xfade_time = 0.09
	action.allow_transition_to_self = true
	action.input_count = actions.size() + 1
	action.set_input_name(0, "move")
	for i in actions.size():
		action.set_input_name(i + 1, actions[i])
	for i in actions.size() + 1:
		action.set_input_reset(i, i > 0)
	root.add_node(&"action", action, Vector2(420, 0))
	root.connect_node(&"action", 0, &"move")
	for i in actions.size():
		root.add_node(actions[i], _anim(actions[i]), Vector2(0, 160 + i * 130))
		root.connect_node(&"action", i + 1, actions[i])
	root.connect_node(&"output", 0, &"action")
	return root


func _model(who: String, out: String, speeds: Dictionary, actions: Array, blinks: bool) -> void:
	var tree_path := out + "_animation.tres"
	ResourceSaver.save(_tree(who, speeds, actions), tree_path)
	var root := L.scripted(Node3D.new(), "res://characters/shared/character_model.gd") as Node3D
	root.name = who.capitalize() + "Model"
	var body := L.add(root, L.instance(CH + who + ".glb"), "Body")
	var tree := L.add(root, AnimationTree.new(), "AnimationTree") as AnimationTree
	tree.tree_root = load(tree_path)
	tree.root_node = NodePath("../Body")
	tree.anim_player = NodePath("../Body/AnimationPlayer")
	tree.active = false
	var meshes: Array[MeshInstance3D] = []
	for m in body.find_children("*", "MeshInstance3D", true, false):
		meshes.append(m as MeshInstance3D)
	if who == "maren":
		var hand := L.add(root, BoneAttachment3D.new(), "RightHand") as BoneAttachment3D
		var skeleton := body.find_children("*", "Skeleton3D", true, false)[0] as Skeleton3D
		hand.use_external_skeleton = true
		hand.external_skeleton = NodePath("../" + String(root.get_path_to(skeleton)))
		hand.bone_name = "RightHandSocket"
		var hammer := L.add(hand, L.instance(CH + "bell_hammer.glb"), "Hammer")
		meshes.append(hammer.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D)
	root.set("tree", tree)
	root.set("meshes", meshes)
	root.set("blinks", blinks)
	L.save(root, out + "_model.tscn")


func _states(actor: Node, folder: String, names: Array) -> void:
	var machine := L.add(actor, L.scripted(Node.new(), "res://core/state_machine.gd"), "StateMachine")
	for n: String in names:
		L.add(machine, L.scripted(Node.new(), "%s/states/%s_state.gd" % [folder, n.to_lower()]), n)
	machine.set("initial", machine.get_child(0))


func _shadow(actor: Node, size: float) -> void:
	var ray := L.add(actor, L.scripted(RayCast3D.new(), "res://core/world/blob_shadow.gd"), "Shadow") as RayCast3D
	ray.position.y = 0.5
	ray.target_position = Vector3(0, -8, 0)
	ray.collision_mask = 1
	ray.set("size", size)
	L.add(ray, L.quad(Vector2.ONE, "blob_shadow", true), "Quad")


func _hurtbox(actor: Node, team: int, radius: float, height: float) -> void:
	var hb := L.add(actor, L.scripted(Area3D.new(), "res://core/combat/hurtbox.gd"), "Hurtbox") as Area3D
	hb.position.y = height * 0.5
	hb.set("team", team)
	hb.set("health", actor.get_node("Health"))
	L.add(hb, L.collider(L.capsule(radius, height)), "Shape")


func _melee(actor: Node, team: int) -> void:
	var m := L.add(actor.get_node("Model"), L.scripted(Node3D.new(), "res://core/combat/melee_attack.gd"), "Melee")
	m.set("team", team)


func _body(name_: String, script: String, layer: int, mask: int, radius: float, height: float) -> CharacterBody3D:
	var b := L.scripted(CharacterBody3D.new(), script) as CharacterBody3D
	b.name = name_
	b.collision_layer = layer
	b.collision_mask = mask
	b.floor_snap_length = 0.35
	b.floor_max_angle = deg_to_rad(50)
	L.add(b, L.collider(L.capsule(radius, height), Vector3(0, height * 0.5, 0)), "Shape")
	return b


func _player() -> void:
	var p := _body("Player", "res://characters/player/player.gd", 2, 1 | 4 | 32, 0.32, 1.62)
	L.add(p, L.instance("res://characters/player/maren_model.tscn"), "Model")
	var h := L.add(p, L.scripted(Node.new(), "res://core/combat/health.gd"), "Health")
	h.set("maximum", 100.0)
	var s := L.add(p, L.scripted(Node.new(), "res://core/combat/gauge.gd"), "Stamina")
	s.set("regen_per_second", 34.0)
	var r := L.add(p, L.scripted(Node.new(), "res://core/combat/gauge.gd"), "Resonance")
	r.set("start_full", false)
	_states(p, "res://characters/player", ["Move", "Air", "Dodge", "Attack", "Skill", "Hit", "Dead", "Busy"])
	_melee(p, 0)
	_hurtbox(p, 0, 0.36, 1.6)
	var reach := L.add(p, L.scripted(Area3D.new(), "res://characters/player/interactor.gd"), "Interactor") as Area3D
	L.add(reach, L.collider(L.sphere(1.5), Vector3(0, 0.9, 0)), "Shape")
	L.add(p, L.scripted(Node.new(), "res://characters/player/lock_on.gd"), "LockOn")
	var trail := L.add(p, L.scripted(MeshInstance3D.new(), "res://characters/player/swing_trail.gd"), "SwingTrail") as MeshInstance3D
	trail.material_override = load("res://materials/trail.tres")
	trail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	trail.set("weapon", p.get_node("Model/RightHand/Hammer"))
	_shadow(p, 1.25)
	var combo: Array[AttackData] = [load("res://data/combat/combo_1.tres"), load("res://data/combat/combo_2.tres"), load("res://data/combat/combo_3.tres")]
	p.set("combo", combo)
	p.set("skill", load("res://data/combat/skill_toll.tres"))
	p.set("dodge", load("res://data/combat/dodge.tres"))
	L.save(p, "res://characters/player/player.tscn")

	var rig := L.scripted(Node3D.new(), "res://characters/player/player_camera.gd") as Node3D
	rig.name = "PlayerCamera"
	var pitch := L.add(rig, Node3D.new(), "Pitch")
	var arm := L.add(pitch, SpringArm3D.new(), "Arm") as SpringArm3D
	arm.shape = L.sphere(0.22)
	arm.collision_mask = 1
	arm.spring_length = 4.3
	arm.margin = 0.05
	var cam := L.add(arm, Camera3D.new(), "Camera") as Camera3D
	cam.fov = 62
	cam.near = 0.12
	cam.far = 320
	cam.current = true
	L.save(rig, "res://characters/player/player_camera.tscn")


func _bram() -> void:
	var b := _body("Bram", "res://characters/npc/npc.gd", 4, 0, 0.48, 1.85)
	L.add(b, L.instance("res://characters/npc/bram_model.tscn"), "Model")
	var it := L.add(b, L.scripted(Area3D.new(), "res://world/props/interactable.gd"), "Interactable")
	L.add(it, L.collider(L.sphere(1.3), Vector3(0, 0.9, 0)), "Shape")
	_shadow(b, 1.6)
	b.set("npc_id", &"bram")
	b.set("display_name", "Bram Oster")
	var steps: Array[StringName] = [&"", &"accept", &"return"]
	b.set("objective_steps", steps)
	var rules: Array[DialogueRule] = []
	for pair: Array in [["", "start"], ["accept", "start"], ["pins", "pins"], ["hushlings", "hushlings"], ["ring", "ring"], ["return", "return"], ["done", "after"]]:
		var r := DialogueRule.new()
		r.quest_id = &"quiet_bell"
		r.step_id = StringName(pair[0] as String)
		r.dialogue = load("res://data/dialogue/bram_%s.tres" % pair[1])
		r.starts_quest = pair[0] == ""
		rules.append(r)
	b.set("rules", rules)
	L.save(b, "res://characters/npc/bram.tscn")


func _hushling() -> void:
	var e := _body("Hushling", "res://characters/enemies/enemy.gd", 4, 1 | 2 | 32, 0.42, 1.9)
	L.add(e, L.instance("res://characters/enemies/hushling_model.tscn"), "Model")
	L.add(e, L.scripted(Node.new(), "res://core/combat/health.gd"), "Health")
	_states(e, "res://characters/enemies", ["Idle", "Chase", "Attack", "Stagger", "Dead"])
	_melee(e, 1)
	_hurtbox(e, 1, 0.55, 2.1)
	_shadow(e, 1.7)
	e.set("data", load("res://data/enemies/hushling.tres"))
	L.save(e, "res://characters/enemies/hushling.tscn")
