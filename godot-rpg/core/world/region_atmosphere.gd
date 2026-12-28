class_name RegionAtmosphere
extends Node
## Blends a region between its hushed and awake looks as [Mood] changes.

@export var world: WorldEnvironment
@export var sun: DirectionalLight3D
@export var water: MeshInstance3D
@export_group("Awake")
@export var sun_color: Color = Color(1.0, 0.94, 0.84)
@export var sun_energy: float = 1.28
@export var fog_color: Color = Color(0.93, 0.84, 0.70)
@export var fog_density: float = 0.0042
@export_group("Hushed")
@export var hush_sun_color: Color = Color(0.80, 0.87, 0.92)
@export var hush_sun_energy: float = 0.62
@export var hush_fog_color: Color = Color(0.61, 0.67, 0.69)
@export var hush_fog_density: float = 0.017


func _ready() -> void:
	Mood.changed.connect(_apply)
	Settings.changed.connect(func() -> void: sun.shadow_enabled = Settings.live_shadows)
	sun.shadow_enabled = Settings.live_shadows
	_apply(Mood.hush)


func _apply(hush: float) -> void:
	var env := world.environment
	sun.light_color = sun_color.lerp(hush_sun_color, hush)
	sun.light_energy = lerpf(sun_energy, hush_sun_energy, hush)
	env.fog_light_color = fog_color.lerp(hush_fog_color, hush)
	env.fog_density = lerpf(fog_density, hush_fog_density, hush)
	var sky := env.sky.sky_material as ShaderMaterial
	sky.set_shader_parameter(&"clear", 1.0 - hush)
	(water.material_override as ShaderMaterial).set_shader_parameter(&"daylight", lerpf(1.0, 0.86, hush))
	RenderingServer.global_shader_parameter_set(&"mist_color", hush_fog_color.lerp(fog_color, (1.0 - hush) * 0.7))
	RenderingServer.global_shader_parameter_set(&"wind_strength", lerpf(1.0, 0.35, hush))
