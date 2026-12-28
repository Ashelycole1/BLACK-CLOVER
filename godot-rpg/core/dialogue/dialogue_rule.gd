class_name DialogueRule
extends Resource
## Picks a conversation by quest progress. The first rule whose step matches wins.

@export var quest_id: StringName
## Step id, "done", or empty for "quest not started".
@export var step_id: StringName
@export var dialogue: DialogueData
## Start the quest when this conversation opens.
@export var starts_quest: bool = false


func matches() -> bool:
	return QuestLog.step_of(quest_id) == step_id
