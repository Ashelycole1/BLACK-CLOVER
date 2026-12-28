class_name DialogueBox
extends CanvasLayer
## Letter-by-letter conversation panel. Advance with interact, attack or jump.

const CHARS_PER_SECOND := 48.0

@onready var panel: Control = $Panel
@onready var speaker: Label = $Panel/Name/Label
@onready var body: Label = $Panel/Paper/Body
@onready var more: Label = $Panel/More

var _data: DialogueData
var _line: int = 0
var _shown: float = 0.0


func _ready() -> void:
	panel.hide()
	set_process(false)
	Events.dialogue_requested.connect(func(d: DialogueData, _s: Node3D) -> void: open.call_deferred(d))


func is_open() -> bool:
	return _data != null


func open(data: DialogueData) -> void:
	_data = data
	_line = 0
	panel.show()
	set_process(true)
	_present()


func _present() -> void:
	var line := _data.lines[_line]
	speaker.text = line.speaker
	body.text = line.text
	body.visible_characters = 0
	_shown = 0.0
	more.hide()
	Sfx.play_ui(&"page", -14.0)


func _process(delta: float) -> void:
	if body.visible_characters >= body.text.length():
		more.visible = fmod(Time.get_ticks_msec() / 1000.0, 1.0) < 0.65
		return
	_shown += delta * CHARS_PER_SECOND
	body.visible_characters = mini(int(_shown), body.text.length())


func _input(event: InputEvent) -> void:
	if _data == null or get_tree().paused:
		return
	if event.is_action_pressed(&"interact") or event.is_action_pressed(&"attack") or event.is_action_pressed(&"jump"):
		get_viewport().set_input_as_handled()
		advance()


func advance() -> void:
	if body.visible_characters < body.text.length():
		body.visible_characters = body.text.length()
		return
	_line += 1
	if _line < _data.lines.size():
		_present()
		return
	var id := _data.id
	_data = null
	panel.hide()
	set_process(false)
	Events.dialogue_finished.emit(id)
