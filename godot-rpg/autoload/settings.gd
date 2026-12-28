extends Node
## Player preferences, stored separately from save games.

signal changed

const PATH := "user://settings.cfg"

var mouse_sensitivity: float = 0.0026
var stick_sensitivity: float = 2.8
var invert_y: bool = false
var master_volume: float = 0.8
## Off by default: the ground already carries baked sun shadows, and a live shadow map
## costs an extra pass on integrated graphics.
var live_shadows: bool = false
var outlines: bool = true
## 3D resolution multiplier; the interface always stays at native resolution.
var render_scale: float = 1.0


func _ready() -> void:
	InputActions.register()
	load_from_disk()
	apply()


func apply() -> void:
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(master_volume, 0.001)))
	AudioServer.set_bus_mute(0, master_volume <= 0.001)
	get_viewport().scaling_3d_scale = render_scale
	changed.emit()


func load_from_disk() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(PATH) != OK:
		return
	mouse_sensitivity = cfg.get_value("input", "mouse_sensitivity", mouse_sensitivity)
	invert_y = cfg.get_value("input", "invert_y", invert_y)
	master_volume = cfg.get_value("audio", "master", master_volume)
	live_shadows = cfg.get_value("video", "live_shadows", live_shadows)
	outlines = cfg.get_value("video", "outlines", outlines)
	render_scale = cfg.get_value("video", "render_scale", render_scale)


func save_to_disk() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("input", "mouse_sensitivity", mouse_sensitivity)
	cfg.set_value("input", "invert_y", invert_y)
	cfg.set_value("audio", "master", master_volume)
	cfg.set_value("video", "live_shadows", live_shadows)
	cfg.set_value("video", "outlines", outlines)
	cfg.set_value("video", "render_scale", render_scale)
	cfg.save(PATH)
