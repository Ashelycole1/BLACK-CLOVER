class_name InputActions
extends RefCounted
## Default bindings for keyboard/mouse and gamepad, registered once at start-up.
## Kept in code so both devices sit side by side in one readable table.

const DEADZONE := 0.25

const KEYS: Dictionary[StringName, Array] = {
	&"move_forward": [KEY_W, KEY_UP],
	&"move_back": [KEY_S, KEY_DOWN],
	&"move_left": [KEY_A, KEY_LEFT],
	&"move_right": [KEY_D, KEY_RIGHT],
	&"jump": [KEY_SPACE],
	&"dodge": [KEY_SHIFT],
	&"skill": [KEY_Q],
	&"interact": [KEY_E],
	&"lock_on": [KEY_TAB],
	&"journal": [KEY_J],
	&"pause": [KEY_ESCAPE],
	&"attack": [KEY_F],
	&"look_left": [], &"look_right": [], &"look_up": [], &"look_down": [],
}
const MOUSE: Dictionary[StringName, int] = {
	&"attack": MOUSE_BUTTON_LEFT, &"skill": MOUSE_BUTTON_RIGHT, &"lock_on": MOUSE_BUTTON_MIDDLE,
}
const PAD: Dictionary[StringName, int] = {
	&"attack": JOY_BUTTON_X, &"jump": JOY_BUTTON_A, &"dodge": JOY_BUTTON_B, &"interact": JOY_BUTTON_Y,
	&"skill": JOY_BUTTON_RIGHT_SHOULDER, &"lock_on": JOY_BUTTON_RIGHT_STICK, &"pause": JOY_BUTTON_START, &"journal": JOY_BUTTON_BACK,
}
const AXES: Dictionary[StringName, Vector2i] = {
	&"move_left": Vector2i(JOY_AXIS_LEFT_X, -1), &"move_right": Vector2i(JOY_AXIS_LEFT_X, 1),
	&"move_forward": Vector2i(JOY_AXIS_LEFT_Y, -1), &"move_back": Vector2i(JOY_AXIS_LEFT_Y, 1),
	&"look_left": Vector2i(JOY_AXIS_RIGHT_X, -1), &"look_right": Vector2i(JOY_AXIS_RIGHT_X, 1),
	&"look_up": Vector2i(JOY_AXIS_RIGHT_Y, -1), &"look_down": Vector2i(JOY_AXIS_RIGHT_Y, 1),
}


static func register() -> void:
	for action: StringName in KEYS:
		if InputMap.has_action(action):
			continue
		InputMap.add_action(action, DEADZONE)
		for code: int in KEYS[action]:
			var key := InputEventKey.new()
			key.physical_keycode = code as Key
			InputMap.action_add_event(action, key)
		if MOUSE.has(action):
			var mouse := InputEventMouseButton.new()
			mouse.button_index = MOUSE[action] as MouseButton
			InputMap.action_add_event(action, mouse)
		if PAD.has(action):
			var pad := InputEventJoypadButton.new()
			pad.button_index = PAD[action] as JoyButton
			InputMap.action_add_event(action, pad)
		if AXES.has(action):
			var axis := InputEventJoypadMotion.new()
			axis.axis = AXES[action].x as JoyAxis
			axis.axis_value = AXES[action].y
			InputMap.action_add_event(action, axis)


static func using_pad() -> bool:
	return not Input.get_connected_joypads().is_empty()


## Short label for on-screen prompts.
static func label(action: StringName) -> String:
	if using_pad():
		var names: Dictionary[int, String] = {JOY_BUTTON_X: "X", JOY_BUTTON_A: "A", JOY_BUTTON_B: "B", JOY_BUTTON_Y: "Y", JOY_BUTTON_RIGHT_SHOULDER: "RB"}
		return names.get(PAD.get(action, -1), "?")
	var keys: Array = KEYS.get(action, [])
	return OS.get_keycode_string(keys[0]) if not keys.is_empty() else "?"
