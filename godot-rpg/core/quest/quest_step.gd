class_name QuestStep
extends Resource
## One objective. Progress is counted from [Events]; see [QuestState].

enum Kind { TALK, COLLECT, DEFEAT, USE }

@export var id: StringName
@export var kind: Kind = Kind.TALK
## NPC id, item id, enemy kind or object id.
@export var target: StringName
@export_range(1, 99) var count: int = 1
@export_multiline var description: String
