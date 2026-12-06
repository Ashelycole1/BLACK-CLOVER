# Research

Scripts that pull Black Clover canon facts from the Fandom wiki's MediaWiki API (Python 3, stdlib only).
They run outside the conversation, so large pages never need to be read by hand.

| Script | Output |
|--------|--------|
| `scripts/fetch_wiki.py [--refresh]` | `raw/*.json` (cache, git-ignored) and `data/{characters,squads,world,arcs,enemies}.json` |
| `scripts/fetch_spells.py` | `data/spells.json`: canon spell names grouped by magic type |
| `scripts/fetch_appearance.py` | `data/appearance.json` + `CHARACTER_DESIGNS.md`: heights, hair/eye colours, outfits (text facts for our own models) |
| `scripts/build_digest.py` | `BLACK_CLOVER_RESEARCH.md`: the compact digest the design docs cite |

Run everything with `npm run research`. To research more topics, add page titles to `scripts/pages.json`
(use the wiki's exact title; the script prints `MISSING:` for unknown pages) and re-run.

Wiki text is CC BY-SA. It is used here for facts only and never ships in the game.

## Licence of the research text
Files in `research/data/` and the generated `BLACK_CLOVER_RESEARCH.md` / `CHARACTER_DESIGNS.md` contain short excerpts from the
[Black Clover Fandom wiki](https://blackclover.fandom.com), licensed **CC BY-SA 3.0**. They are shared here under the same licence
with this attribution. The game itself ships none of this text.
