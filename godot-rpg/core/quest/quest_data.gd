class_name QuestData
extends Resource

@export var id: StringName
@export var title: String
@export_multiline var summary: String
@export var steps: Array[QuestStep] = []
