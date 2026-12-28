# World roadmap

Build one region at a time. Do not start the next until the current one is finished, tested and inside the render budget.
All names and places are original to this game. Everything below Tarnhollow is a proposal.

| Order | Region | Idea | New thing for the player |
|---|---|---|---|
| 1 | **Tarnhollow** | Misty lakeside village of bell-founders | Built: movement, combat, Toll, The Quiet Bell |
| 2 | **Kilnmere** | Terraced clay town along the east road, glazed tile walls, kiln smoke, warm dusk | A second skill that holds one note and shields; a potter companion quest |
| 3 | **The Sounding Fen** | Reed marsh on stilts where Hushlings are woven | A new enemy that copies the last sound it heard; paths opened by ringing chimes in order |
| 4 | **Hallow Stair** | Cliff monastery of wind-organs | Vertical climbing route, wind that pushes jumps |
| 5 | **The Unstruck City** | Silent stone capital that never rang its bell | Finale: who asked for the quiet, and why |

## Before region 2

1. Check the frame rate on the target laptop and fix whatever it shows.
2. Replace Maren's model and clips, since she is on screen all the time.
3. Add an interior, to prove indoor cameras and lighting.
4. Put a road exit at the `east_road` marker that calls `GameRoot.travel`.

## Checklist for a region

- `data/regions/<id>.tres` and `world/regions/<id>/<id>.tscn` with a `Region` root and `Markers`
- Its own silhouette and palette, sharing the kit shaders
- One main quest and at least one side story
- Every quest id covered by a content test, and the playthrough extended to finish it
- `measure.tscn` run with its points, worst view under 150 draw calls and 150,000 triangles
