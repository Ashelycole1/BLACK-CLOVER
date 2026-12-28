extends RefCounted
## Builds the shared theme, every interface scene, the play session root and the title screen.

const L := preload("res://tools/godot/build_lib.gd")
const UI := "res://ui/"
const FULL := Control.PRESET_FULL_RECT

var theme: Theme


func run() -> void:
	_theme()
	_hud()
	_dialogue()
	_pause()
	_veil()
	_defeat()
	_title()
	_game_root()


func _flat(bg: Color, pad: Vector2, border: Color = Color.TRANSPARENT, left: int = 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.content_margin_left = pad.x
	s.content_margin_right = pad.x
	s.content_margin_top = pad.y
	s.content_margin_bottom = pad.y
	s.border_width_left = left
	s.border_color = border
	s.corner_radius_top_left = 2
	s.corner_radius_bottom_right = 12
	s.corner_radius_top_right = 2
	s.corner_radius_bottom_left = 2
	return s


func _theme() -> void:
	theme = Theme.new()
	theme.default_font_size = 19
	var heading := FontVariation.new()
	heading.variation_embolden = 0.9
	heading.spacing_glyph = 1
	ResourceSaver.save(heading, UI + "heading_font.tres")
	theme.set_color("font_color", "Label", UiKit.PAPER)
	theme.set_type_variation("Heading", "Label")
	theme.set_font("font", "Heading", load(UI + "heading_font.tres"))
	theme.set_font_size("font_size", "Heading", 22)
	theme.set_color("font_color", "Heading", UiKit.AMBER)
	theme.set_stylebox("panel", "PanelContainer", _flat(Color(UiKit.INK, 0.82), Vector2(18, 12), UiKit.BRONZE, 4))
	var normal := _flat(Color(UiKit.INK, 0.86), Vector2(22, 10), UiKit.VERDIGRIS, 4)
	theme.set_stylebox("normal", "Button", normal)
	theme.set_stylebox("hover", "Button", _flat(Color(UiKit.TEAL, 0.95), Vector2(22, 10), UiKit.AMBER, 4))
	theme.set_stylebox("pressed", "Button", _flat(UiKit.BRONZE, Vector2(22, 10), UiKit.AMBER, 4))
	var focus := _flat(Color.TRANSPARENT, Vector2(22, 10), UiKit.AMBER, 4)
	focus.border_width_bottom = 2
	focus.border_width_top = 2
	focus.border_width_right = 2
	theme.set_stylebox("focus", "Button", focus)
	for c: String in ["font_color", "font_focus_color", "font_hover_color", "font_pressed_color"]:
		theme.set_color(c, "Button", UiKit.PAPER)
		theme.set_color(c, "CheckButton", UiKit.PAPER)
	for s: String in ["normal", "pressed", "hover", "hover_pressed"]:
		theme.set_stylebox(s, "CheckButton", _flat(Color(UiKit.TEAL, 0.5 if s.begins_with("hover") else 0.0), Vector2(8, 5)))
	theme.set_stylebox("focus", "CheckButton", focus)
	theme.set_color("font_hover_pressed_color", "CheckButton", UiKit.PAPER)
	var track := _flat(Color(UiKit.PAPER, 0.25), Vector2(0, 3))
	var fill := _flat(UiKit.VERDIGRIS, Vector2(0, 3))
	theme.set_stylebox("slider", "HSlider", track)
	theme.set_stylebox("grabber_area", "HSlider", fill)
	theme.set_stylebox("grabber_area_highlight", "HSlider", _flat(UiKit.AMBER, Vector2(0, 3)))
	ResourceSaver.save(theme, UI + "theme.tres")
	theme = load(UI + "theme.tres")


func _layer(name_: String, script: String, order: int, always: bool = false) -> CanvasLayer:
	var c := L.scripted(CanvasLayer.new(), UI + script) as CanvasLayer
	c.name = name_
	c.layer = order
	if always:
		c.process_mode = Node.PROCESS_MODE_ALWAYS
	return c


func _label(parent: Node, name_: String, text: String = "", size: int = 0, heading: bool = false, align: HorizontalAlignment = HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := L.add(parent, Label.new(), name_) as Label
	l.text = text
	l.horizontal_alignment = align
	if heading:
		l.theme_type_variation = &"Heading"
	if size > 0:
		l.add_theme_font_size_override("font_size", size)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


func _outlined(l: Label, px: int = 7) -> void:
	l.add_theme_constant_override("outline_size", px)
	l.add_theme_color_override("font_outline_color", Color(UiKit.INK, 0.9))


## Anchors as fractions, then pixel offsets, both as Rect2(left, top, right, bottom).
func _rect(c: Control, anchor: Vector4, offset: Vector4) -> void:
	c.anchor_left = anchor.x
	c.anchor_top = anchor.y
	c.anchor_right = anchor.z
	c.anchor_bottom = anchor.w
	c.offset_left = offset.x
	c.offset_top = offset.y
	c.offset_right = offset.z
	c.offset_bottom = offset.w


func _hud() -> void:
	var hud := _layer("HUD", "hud.gd", 5)
	var markers := L.add(hud, L.scripted(Control.new(), UI + "markers.gd"), "Markers") as Control
	markers.set_anchors_preset(FULL)
	markers.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var vitals := L.add(hud, L.scripted(Control.new(), UI + "vitals.gd"), "Vitals") as Control
	_rect(vitals, Vector4.ZERO, Vector4(22, 18, 430, 128))
	vitals.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var box := L.add(hud, PanelContainer.new(), "QuestBox") as PanelContainer
	_rect(box, Vector4(1, 0, 1, 0), Vector4(-356, 24, -24, 100))
	box.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	var rows := L.add(box, VBoxContainer.new(), "Rows") as VBoxContainer
	_label(rows, "Title", "", 0, true)
	var step := _label(rows, "Step", "", 17)
	step.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	step.custom_minimum_size.x = 296
	var prompt := L.add(hud, PanelContainer.new(), "Prompt") as PanelContainer
	_rect(prompt, Vector4(.5, 1, .5, 1), Vector4(-10, -168, 10, -124))
	prompt.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_label(prompt, "Label", "", 20)
	var toast := _label(hud, "Toast", "", 25, true, HORIZONTAL_ALIGNMENT_CENTER)
	_rect(toast, Vector4(0, 0, 1, 0), Vector4(0, 150, 0, 190))
	_outlined(toast)
	var hint := _label(hud, "Hint", "", 16, false, HORIZONTAL_ALIGNMENT_CENTER)
	_rect(hint, Vector4(0, 1, 1, 1), Vector4(0, -46, 0, -20))
	_outlined(hint, 6)
	for c in hud.get_children():
		(c as Control).theme = theme
	L.save(hud, UI + "hud.tscn")


func _dialogue() -> void:
	var d := _layer("DialogueBox", "dialogue_box.gd", 6)
	var panel := L.add(d, Control.new(), "Panel") as Control
	panel.theme = theme
	_rect(panel, Vector4(.5, 1, .5, 1), Vector4(-440, -212, 440, -34))
	var paper := L.add(panel, PanelContainer.new(), "Paper") as PanelContainer
	paper.set_anchors_preset(FULL)
	var sheet := _flat(Color(UiKit.PAPER, 0.97), Vector2(34, 34), UiKit.BRONZE, 6)
	sheet.corner_radius_bottom_right = 26
	sheet.shadow_color = Color(UiKit.INK, 0.45)
	sheet.shadow_size = 8
	paper.add_theme_stylebox_override("panel", sheet)
	var body := _label(paper, "Body", "", 23)
	body.add_theme_color_override("font_color", UiKit.INK)
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	body.size_flags_vertical = Control.SIZE_FILL
	var tag := L.add(panel, PanelContainer.new(), "Name") as PanelContainer
	_rect(tag, Vector4.ZERO, Vector4(26, -24, 60, 18))
	tag.add_theme_stylebox_override("panel", _flat(UiKit.TEAL, Vector2(20, 6), UiKit.AMBER, 4))
	_label(tag, "Label", "", 21, true).add_theme_color_override("font_color", UiKit.PAPER)
	var more := _label(panel, "More", "Continue", 16, false, HORIZONTAL_ALIGNMENT_RIGHT)
	more.add_theme_color_override("font_color", UiKit.TEAL)
	_rect(more, Vector4(1, 1, 1, 1), Vector4(-190, -36, -34, -10))
	L.save(d, UI + "dialogue_box.tscn")


func _button(parent: Node, name_: String, text: String) -> Button:
	var b := L.add(parent, Button.new(), name_) as Button
	b.text = text
	b.alignment = HORIZONTAL_ALIGNMENT_LEFT
	b.custom_minimum_size = Vector2(230, 46)
	return b


func _slider(parent: Node, name_: String, text: String, lo: float, hi: float, step: float) -> void:
	_label(parent, name_ + "Label", text, 16)
	var s := L.add(parent, HSlider.new(), name_) as HSlider
	s.min_value = lo
	s.max_value = hi
	s.step = step
	s.custom_minimum_size = Vector2(300, 24)


func _pause() -> void:
	var p := _layer("PauseMenu", "pause_menu.gd", 10, true)
	var root := L.add(p, Control.new(), "Root") as Control
	root.set_anchors_preset(FULL)
	root.theme = theme
	var dim := L.add(root, ColorRect.new(), "Dim") as ColorRect
	dim.set_anchors_preset(FULL)
	dim.color = Color(UiKit.INK, 0.72)
	var sheet := L.add(root, PanelContainer.new(), "Sheet") as PanelContainer
	_rect(sheet, Vector4(.5, .5, .5, .5), Vector4(-440, -300, 440, 300))
	sheet.add_theme_stylebox_override("panel", _flat(Color(UiKit.INK, 0.96), Vector2(40, 30), UiKit.BRONZE, 6))
	var cols := L.add(sheet, HBoxContainer.new(), "Columns") as HBoxContainer
	cols.add_theme_constant_override("separation", 50)
	var menu := L.add(cols, VBoxContainer.new(), "Menu") as VBoxContainer
	menu.add_theme_constant_override("separation", 10)
	_label(menu, "Heading", "Paused", 32, true)
	_button(menu, "Resume", "Resume")
	_button(menu, "Save", "Save")
	_button(menu, "Title", "Save and go to title")
	_button(menu, "Quit", "Quit without saving")
	var right := L.add(cols, VBoxContainer.new(), "Right") as VBoxContainer
	right.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right.add_theme_constant_override("separation", 5)
	_label(right, "JournalHeading", "Journal", 22, true)
	var journal := _label(right, "Journal", "", 16)
	journal.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	journal.size_flags_vertical = Control.SIZE_EXPAND_FILL
	journal.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	_label(right, "SettingsHeading", "Settings", 22, true)
	_slider(right, "Volume", "Volume", 0, 1, 0.05)
	_slider(right, "Sensitivity", "Mouse sensitivity", 0.0008, 0.006, 0.0002)
	_slider(right, "RenderScale", "3D resolution", 0.5, 1.0, 0.05)
	for t: Array in [["Invert", "Invert vertical look"], ["Outlines", "Ink outlines"], ["Shadows", "Live shadows (slower)"]]:
		var c := L.add(right, CheckButton.new(), t[0]) as CheckButton
		c.text = t[1]
	L.save(p, UI + "pause_menu.tscn")


func _veil() -> void:
	var v := _layer("LoadingVeil", "loading_veil.gd", 20)
	var cover := L.add(v, ColorRect.new(), "Cover") as ColorRect
	cover.set_anchors_preset(FULL)
	cover.color = Color(0.09, 0.14, 0.16)
	cover.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var card := L.add(v, VBoxContainer.new(), "Card") as VBoxContainer
	card.theme = theme
	_rect(card, Vector4(0, .5, 1, .5), Vector4(0, -190, 0, -70))
	card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_outlined(_label(card, "Place", "", 56, true, HORIZONTAL_ALIGNMENT_CENTER), 10)
	_outlined(_label(card, "Subtitle", "", 22, false, HORIZONTAL_ALIGNMENT_CENTER))
	L.save(v, UI + "loading_veil.tscn")


func _defeat() -> void:
	var d := _layer("DefeatOverlay", "defeat_overlay.gd", 8)
	var c := L.add(d, VBoxContainer.new(), "Center") as VBoxContainer
	c.theme = theme
	_rect(c, Vector4(0, .5, 1, .5), Vector4(0, -80, 0, 60))
	_outlined(_label(c, "Heading", "The hush closes in", 44, true, HORIZONTAL_ALIGNMENT_CENTER), 10)
	_outlined(_label(c, "Body", "Maren will wake at the last safe place. Quest progress is kept.", 20, false, HORIZONTAL_ALIGNMENT_CENTER))
	L.save(d, UI + "defeat_overlay.tscn")


func _title() -> void:
	var t := L.scripted(Control.new(), UI + "title_screen.gd") as Control
	t.name = "TitleScreen"
	t.set_anchors_preset(FULL)
	t.theme = theme
	var back := L.add(t, ColorRect.new(), "Colour") as ColorRect
	back.set_anchors_preset(FULL)
	back.color = Color(0.16, 0.26, 0.28)
	if ResourceLoader.exists("res://assets/ui/title_backdrop.png"):
		var pic := L.add(t, TextureRect.new(), "Backdrop") as TextureRect
		pic.texture = load("res://assets/ui/title_backdrop.png")
		pic.set_anchors_preset(FULL)
		pic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		pic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var shade := L.add(t, TextureRect.new(), "Shade") as TextureRect
	var g := Gradient.new()
	g.set_color(0, Color(UiKit.INK, 0.86))
	g.set_color(1, Color(UiKit.INK, 0.0))
	var gt := GradientTexture2D.new()
	gt.gradient = g
	gt.width = 128
	gt.height = 4
	shade.texture = gt
	shade.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_rect(shade, Vector4(0, 0, .62, 1), Vector4.ZERO)
	var name_ := _label(t, "Name", "The Quiet Bell", 74, true)
	_rect(name_, Vector4(0, 0, 0, 0), Vector4(84, 150, 800, 250))
	var sub := _label(t, "Tagline", "A tale of Tarnhollow", 24)
	_rect(sub, Vector4.ZERO, Vector4(90, 246, 800, 282))
	var menu := L.add(t, VBoxContainer.new(), "Menu") as VBoxContainer
	_rect(menu, Vector4.ZERO, Vector4(88, 340, 380, 640))
	menu.add_theme_constant_override("separation", 12)
	_button(menu, "Continue", "Continue")
	_button(menu, "New", "New journey")
	_button(menu, "Quit", "Quit")
	var note := _label(menu, "Note", "", 16)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	L.save(t, UI + "title_screen.tscn")


func _game_root() -> void:
	var r := L.scripted(Node3D.new(), "res://world/game_root.gd") as Node3D
	r.name = "GameRoot"
	var holder := L.add(r, Node3D.new(), "World") as Node3D
	var loader := L.add(r, L.scripted(Node.new(), "res://core/world/region_loader.gd"), "RegionLoader")
	loader.set("holder", holder)
	L.add(r, L.instance("res://characters/player/player.tscn"), "Player")
	L.add(r, L.instance("res://characters/player/player_camera.tscn"), "PlayerCamera")
	L.add(r, L.scripted(Node3D.new(), "res://world/props/hit_effects.gd"), "HitEffects")
	for pair: Array in [["HUD", "hud"], ["DialogueBox", "dialogue_box"], ["DefeatOverlay", "defeat_overlay"], ["PauseMenu", "pause_menu"], ["LoadingVeil", "loading_veil"]]:
		L.add(r, L.instance(UI + pair[1] + ".tscn"), pair[0])
	L.save(r, "res://world/game_root.tscn")
