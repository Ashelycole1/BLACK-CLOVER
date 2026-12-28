class_name LoadingVeil
extends CanvasLayer
## Covers region loads and defeats, then names the place as it lifts.

@onready var cover: ColorRect = $Cover
@onready var card: Control = $Card
@onready var place: Label = $Card/Place
@onready var subtitle: Label = $Card/Subtitle

var _tween: Tween


func _ready() -> void:
	cover.color.a = 1.0
	card.modulate.a = 0.0


func drop(seconds: float = 0.25) -> void:
	_restart()
	_tween.tween_property(cover, "color:a", 1.0, seconds)


func lift(data: RegionData) -> void:
	_restart()
	_tween.tween_property(cover, "color:a", 0.0, 0.9)
	if data == null:
		return
	place.text = data.display_name
	subtitle.text = data.subtitle
	_tween.tween_property(card, "modulate:a", 1.0, 0.7)
	_tween.tween_property(card, "modulate:a", 0.0, 1.0).set_delay(2.4)


func _restart() -> void:
	if _tween:
		_tween.kill()
	_tween = create_tween()
