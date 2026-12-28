extends Node
## Single-slot save with a temporary file and a backup, so a crash mid-write cannot lose progress.

signal saved

const PATH := "user://save.json"

## Tests point this somewhere else.
var path: String = PATH


func exists() -> bool:
	return not read().is_empty()


func write(data: Dictionary) -> bool:
	var tmp := path + ".tmp"
	var file := FileAccess.open(tmp, FileAccess.WRITE)
	if file == null:
		push_error("Cannot write save: %s" % error_string(FileAccess.get_open_error()))
		return false
	file.store_string(SaveCodec.encode(data))
	file.close()
	if FileAccess.file_exists(path):
		DirAccess.copy_absolute(path, path + ".bak")
	if DirAccess.rename_absolute(tmp, path) != OK:
		return false
	saved.emit()
	return true


## Falls back to the backup when the main file is damaged.
func read() -> Dictionary:
	for candidate: String in [path, path + ".bak"]:
		if FileAccess.file_exists(candidate):
			var data := SaveCodec.decode(FileAccess.get_file_as_string(candidate))
			if not data.is_empty():
				return data
	return {}


func erase() -> void:
	for suffix: String in ["", ".bak", ".tmp"]:
		if FileAccess.file_exists(path + suffix):
			DirAccess.remove_absolute(path + suffix)
