class_name Hud
extends CanvasLayer

@onready var vitals: Vitals = $Vitals
@onready var markers: WorldMarkers = $Markers
@onready var quest_box: PanelContainer = $QuestBox
@onready var quest_title: Label = $QuestBox/Rows/Title
@onready var quest_step: Label = $QuestBox/Rows/Step
@onready var prompt: PanelContainer = $Prompt
@onready var prompt_label: Label = $Prompt/Label
@onready var toast: Label = $Toast
@onready var hint: Label = $Hint

## Shown before any quest has begun.
@export var opening_title: String = "Tarnhollow"
@export_multiline var opening_text: String = "Find Bram Oster at the foundry"

var _toast_tween: Tween


func _ready() -> void:
	prompt.hide()
	toast.modulate.a = 0.0
	Events.player_spawned.connect(_on_player)
	Events.prompt_changed.connect(_on_prompt)
	Events.toast.connect(show_toast)
	Events.dialogue_requested.connect(func(_d: DialogueData, _s: Node3D) -> void: _show_all(false))
	Events.dialogue_finished.connect(func(_i: StringName) -> void: _show_all(true))
	QuestLog.quest_started.connect(func(_q: QuestState) -> void: refresh_quest())
	QuestLog.quest_changed.connect(_on_quest_changed)
	QuestLog.quest_completed.connect(func(q: QuestState) -> void: show_toast("Quest complete: %s" % q.data.title, 5.0))
	hint.text = "WASD move   Mouse look   LMB attack   RMB Toll   Shift dodge   Space jump   Tab lock on   Esc menu"
	if InputActions.using_pad():
		hint.text = "Left stick move   Right stick look   X attack   RB Toll   B dodge   A jump   R3 lock on   Start menu"
	create_tween().tween_property(hint, "modulate:a", 0.0, 1.5).set_delay(14.0)


func _on_player(player: Player) -> void:
	vitals.bind(player)
	markers.player = player
	refresh_quest()


func _on_prompt(text: String) -> void:
	prompt.visible = text != ""
	prompt_label.text = "[%s]  %s" % [InputActions.label(&"interact"), text]


func _on_quest_changed(q: QuestState) -> void:
	refresh_quest()
	quest_box.modulate = Color(1.5, 1.35, 1.0)
	create_tween().tween_property(quest_box, "modulate", Color.WHITE, 0.8)
	Sfx.play_ui(&"quest", -10.0)
	if q.current_step() and q.progress_of(q.current_step()) == 0:
		show_toast(q.current_step().description)


func refresh_quest() -> void:
	var q := QuestLog.active()
	if q == null:
		var done := QuestLog.step_of(&"quiet_bell") == &"done"
		quest_title.text = "The Quiet Bell" if done else opening_title
		quest_step.text = "Tarnhollow has its voice back." if done else opening_text
		return
	var step := q.current_step()
	quest_title.text = q.data.title
	quest_step.text = step.description + ("   %d / %d" % [q.progress_of(step), step.count] if step.count > 1 else "")


func show_toast(text: String, seconds: float = 2.6) -> void:
	toast.text = text
	if _toast_tween:
		_toast_tween.kill()
	_toast_tween = create_tween()
	_toast_tween.tween_property(toast, "modulate:a", 1.0, 0.2)
	_toast_tween.tween_property(toast, "modulate:a", 0.0, 0.6).set_delay(seconds)


func _show_all(on: bool) -> void:
	vitals.visible = on
	quest_box.visible = on
	hint.visible = on
