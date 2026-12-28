class_name PauseMenu
extends CanvasLayer
## Pause, journal and settings on one sheet.

@onready var root: Control = $Root
@onready var resume: Button = $Root/Sheet/Columns/Menu/Resume
@onready var journal: Label = $Root/Sheet/Columns/Right/Journal
@onready var volume: HSlider = $Root/Sheet/Columns/Right/Volume
@onready var sensitivity: HSlider = $Root/Sheet/Columns/Right/Sensitivity
@onready var scale_slider: HSlider = $Root/Sheet/Columns/Right/RenderScale
@onready var invert: CheckButton = $Root/Sheet/Columns/Right/Invert
@onready var outlines: CheckButton = $Root/Sheet/Columns/Right/Outlines
@onready var shadows: CheckButton = $Root/Sheet/Columns/Right/Shadows


func _ready() -> void:
	root.hide()
	resume.pressed.connect(close)
	($Root/Sheet/Columns/Menu/Save as Button).pressed.connect(_on_save)
	($Root/Sheet/Columns/Menu/Title as Button).pressed.connect(_on_title)
	($Root/Sheet/Columns/Menu/Quit as Button).pressed.connect(func() -> void: get_tree().quit())
	volume.value_changed.connect(func(v: float) -> void: Settings.master_volume = v; Settings.apply())
	sensitivity.value_changed.connect(func(v: float) -> void: Settings.mouse_sensitivity = v)
	scale_slider.value_changed.connect(func(v: float) -> void: Settings.render_scale = v; Settings.apply())
	invert.toggled.connect(func(v: bool) -> void: Settings.invert_y = v)
	outlines.toggled.connect(func(v: bool) -> void: Settings.outlines = v; Settings.apply())
	shadows.toggled.connect(func(v: bool) -> void: Settings.live_shadows = v; Settings.apply())


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"pause") or event.is_action_pressed(&"journal"):
		get_viewport().set_input_as_handled()
		if root.visible:
			close()
		elif Game.player and not Game.player.health.is_dead():
			open()


func open() -> void:
	volume.set_value_no_signal(Settings.master_volume)
	sensitivity.set_value_no_signal(Settings.mouse_sensitivity)
	scale_slider.set_value_no_signal(Settings.render_scale)
	invert.set_pressed_no_signal(Settings.invert_y)
	outlines.set_pressed_no_signal(Settings.outlines)
	shadows.set_pressed_no_signal(Settings.live_shadows)
	journal.text = _journal_text()
	get_tree().paused = true
	root.show()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	resume.grab_focus()


func close() -> void:
	Settings.save_to_disk()
	root.hide()
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _journal_text() -> String:
	if QuestLog.quests.is_empty():
		return "No quests yet. Bram Oster is waiting at the foundry."
	var out := ""
	for id: StringName in QuestLog.quests:
		var q := QuestLog.quests[id]
		out += q.data.title + "\n" + q.data.summary + "\n"
		for i in q.data.steps.size():
			if i > q.step_index:
				break
			var step := q.data.steps[i]
			var count := "  %d / %d" % [q.progress_of(step), step.count] if step.count > 1 else ""
			out += "%s %s%s\n" % ["done:" if i < q.step_index else "now:", step.description, count]
	return out


func _on_save() -> void:
	Events.toast.emit("Progress saved" if Game.save() else "Cannot save right now")
	close()


func _on_title() -> void:
	Game.save()
	Settings.save_to_disk()
	Game.to_title()
