"""List canon spell names per magic type (for naming in-game moves).

Usage: python research/scripts/fetch_spells.py
Output: research/data/spells.json and a short print-out (name lists only).
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import fetch_wiki as fw  # noqa: E402

MAGIC = ["Anti Magic", "Wind Magic", "Water Magic", "Fire Magic", "Dark Magic", "Lightning Magic",
         "Star Magic", "Spatial Magic", "Mercury Magic", "Briar Magic", "Light Magic", "Sword Magic",
         "Ash Magic", "Plant Magic", "Bone Magic", "Gravity Magic", "Beast Magic"]


def spell_names(wt):
    """Spells are listed as {{Portalbox/MagicPage|image|link=Name|Label}} grouped under bold headers."""
    sec = wt.split("==Spells==", 1)[-1]
    out, group = {}, "Spells"
    for line in sec.splitlines():
        h = re.search(r"\{\{Color\|[^|]*\|([^}]+)\}\}", line)
        if h:
            group = h.group(1).strip(); continue
        for m in re.finditer(r"Portalbox/MagicPage\|[^|]*\|link=([^|}]+)", line):
            out.setdefault(group, [])
            n = m.group(1).strip()
            if n not in out[group]:
                out[group].append(n)
    return out


def main():
    pages = fw.fetch_batch(MAGIC)
    result = {}
    for t in MAGIC:
        p = pages.get(t)
        if not p:
            print("missing", t); continue
        result[t] = spell_names(p["wikitext"])
        for g, names in result[t].items():
            print(f"{t} [{g}]: {', '.join(names[:18])}")
    (fw.DATA / "spells.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
