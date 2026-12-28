class_name SaveCodec
extends RefCounted
## Turns save dictionaries into text and back, upgrading older versions one step at a time.

const VERSION := 2


static func encode(data: Dictionary) -> String:
	var out := data.duplicate(true)
	out["version"] = VERSION
	return JSON.stringify(out, "\t")


## Returns an empty dictionary when the text is damaged or comes from a newer build.
static func decode(text: String) -> Dictionary:
	var json := JSON.new()
	if json.parse(text) != OK or not json.data is Dictionary:
		return {}
	var data: Dictionary = json.data
	var version := int(data.get("version", 0))
	if version < 1 or version > VERSION:
		return {}
	while version < VERSION:
		data = _upgrade(data, version)
		version += 1
	data["version"] = VERSION
	return data


static func _upgrade(d: Dictionary, from: int) -> Dictionary:
	match from:
		1:  # v1 kept collected things in "collected"; v2 uses one flag set for everything
			d["flags"] = d.get("collected", [])
			d.erase("collected")
	return d
