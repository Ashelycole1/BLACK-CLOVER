class_name TitleScreen
extends Control

@onready var continue_button: Button = $Menu/Continue
@onready var new_button: Button = $Menu/New
@onready var note: Label = $Menu/Note

var _confirming: bool = false


func _ready() -> void:
	continue_button.visible = SaveGame.exists()
	continue_button.pressed.connect(func() -> void: Game.continue_game())
	new_button.pressed.connect(_on_new)
	($Menu/Quit as Button).pressed.connect(func() -> void: get_tree().quit())
	note.text = ""
	(continue_button if continue_button.visible else new_button).grab_focus()
	Sfx.ambience(&"amb_lake", -16.0)


## Starting over replaces the only save, so ask once.
func _on_new() -> void:
	if continue_button.visible and not _confirming:
		_confirming = true
		new_button.text = "Start over?"
		note.text = "This replaces your saved journey. Press again to confirm."
		return
	Game.new_game()
