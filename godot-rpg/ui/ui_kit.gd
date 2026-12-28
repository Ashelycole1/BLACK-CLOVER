class_name UiKit
extends RefCounted
## Interface palette and shared drawing helpers.

const INK := Color("16282c")
const PAPER := Color("f3e7cb")
const VERDIGRIS := Color("62ad97")
const TEAL := Color("1f7c82")
const BRONZE := Color("c08a42")
const AMBER := Color("ffb23e")
const EMBER := Color("d9603a")


## Bell silhouette as polygon points, height 1, centred on x.
static func bell_points(centre: Vector2, size: float) -> PackedVector2Array:
	var half := [Vector2(0.10, 0.0), Vector2(0.12, 0.10), Vector2(0.26, 0.20), Vector2(0.32, 0.42), Vector2(0.36, 0.66), Vector2(0.50, 0.90), Vector2(0.48, 1.0)]
	var pts := PackedVector2Array()
	for p: Vector2 in half:
		pts.append(centre + Vector2(p.x, p.y - 0.5) * size)
	for i in range(half.size() - 1, -1, -1):
		pts.append(centre + Vector2(-half[i].x, half[i].y - 0.5) * size)
	return pts
