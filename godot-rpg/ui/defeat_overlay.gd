class_name DefeatOverlay
extends CanvasLayer

@onready var label: Control = $Center


func _ready() -> void:
	label.modulate.a = 0.0
	Events.player_died.connect(func() -> void: create_tween().tween_property(label, "modulate:a", 1.0, 0.8).set_delay(0.9))
	Events.player_respawned.connect(func() -> void: label.modulate.a = 0.0)
