"""Black Clover research fetcher (stdlib only).

Pulls pages from the Black Clover Fandom wiki (MediaWiki API), extracts infobox
fields, lead text, section list and ability/spell names, and writes:

  research/raw/<slug>.json        raw wikitext + metadata (cache; re-runs skip these)
  research/data/<group>.json      cleaned structured records
  research/BLACK_CLOVER_RESEARCH.md  compact digest for designers/writers

Usage:  python research/scripts/fetch_wiki.py [--refresh]
Source text is CC BY-SA (Fandom). Facts only are used in design docs; no text is
shipped inside the game.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://blackclover.fandom.com/api.php"
UA = "CloverArenaResearch/0.1 (non-commercial fan project research script)"
ROOT = Path(__file__).resolve().parents[1]
RAW, DATA = ROOT / "raw", ROOT / "data"
PAGES = json.loads((ROOT / "scripts" / "pages.json").read_text(encoding="utf-8"))
REFRESH = "--refresh" in sys.argv


def api(params):
    params = {**params, "format": "json", "formatversion": "2"}
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:  # network hiccup: back off and retry
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))


def slug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def fetch_batch(titles):
    """Fetch up to 50 titles per request, following redirects."""
    out = {}
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]
        res = api({"action": "query", "prop": "revisions", "rvprop": "content",
                   "rvslots": "main", "titles": "|".join(chunk), "redirects": 1})
        q = res.get("query", {})
        back = {r["to"]: r["from"] for r in q.get("redirects", [])}
        norm = {n["to"]: n["from"] for n in q.get("normalized", [])}
        for p in q.get("pages", []):
            asked = back.get(p["title"], p["title"])
            asked = norm.get(asked, asked)
            if p.get("missing"):
                out[asked] = None
                continue
            out[asked] = {"title": p["title"],
                          "wikitext": p["revisions"][0]["slots"]["main"]["content"]}
        time.sleep(0.5)  # be polite
    return out


# ---------- wikitext cleaning ----------
def strip_templates(t):
    # remove nested {{...}} innermost-first
    prev = None
    while prev != t:
        prev = t
        t = re.sub(r"\{\{[^{}]*\}\}", "", t)
    return t


def clean(t):
    t = re.sub(r"<ref[^>]*/>", "", t)
    t = re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S)
    t = strip_templates(t)
    t = re.sub(r"\[\[(?:File|Image):[^\]]*\]\]", "", t)
    t = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"\[\[([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"<br\s*/?>", ", ", t)
    t = re.sub(r"<[^>]+>", "", t)
    t = t.replace("'''", "").replace("''", "")
    t = re.sub(r"[ \t]+", " ", t)
    return t.strip()


def nihongo(t):
    # {{Nihongo|'''Asta'''|アスタ|Asuta}} -> Asta
    return re.sub(r"\{\{Nihongo\|([^|}]*)[^}]*\}\}", r"\1", t)


def infobox(wt):
    m = re.search(r"\{\{Infobox/?[^|\n]*", wt)
    if not m:
        return {}
    depth, i = 0, m.start()
    while i < len(wt):
        if wt.startswith("{{", i):
            depth += 1; i += 2; continue
        if wt.startswith("}}", i):
            depth -= 1; i += 2
            if depth == 0:
                break
            continue
        i += 1
    body = wt[m.start():i]
    fields = {}
    for line in re.split(r"\n\|", body):
        if "=" in line:
            k, v = line.split("=", 1)
            v = clean(nihongo(v)).strip(" ,")
            if v and k.strip().isidentifier():
                fields[k.strip()] = v[:220]
    return fields


def lead(wt, max_chars=700):
    body = wt.split("\n==", 1)[0]
    body = nihongo(body)
    body = re.sub(r"\{\{Nihongo[^}]*\}\}", "", body)
    body = re.sub(r"^:.*$", "", body, flags=re.M)  # hatnotes like ':For X, see Y.'
    text = clean(body)
    paras = [p.strip() for p in text.split("\n") if len(p.strip()) > 40 and not p.strip().startswith("|")]
    out = " ".join(paras)
    if len(out) <= max_chars:
        return out
    return out[:max_chars].rsplit(" ", 1)[0] + "..."


def sections(wt):
    return [s.strip() for s in re.findall(r"^==\s*([^=].*?)\s*==\s*$", wt, flags=re.M)]


def section_text(wt, name):
    m = re.search(r"^==\s*" + re.escape(name) + r"\s*==\s*$(.*?)(?=^==[^=])", wt + "\n==X==", flags=re.M | re.S)
    return m.group(1) if m else ""


def abilities(wt, limit=12):
    txt = section_text(wt, "Battle Prowess") or section_text(wt, "Abilities")
    names = []
    skip = ("Enhanced", "Immense", "Grimoire", "Keen", "Expert", "Master", "High", "Proficient",
            "Advanced", "Skilled", "Excellent", "Great", "Incredible", "Tremendous", "Vast")
    for m in re.finditer(r"^\*+\s*'''(.+?)'''", txt, flags=re.M):
        n = clean(m.group(1)).strip(" :")
        if n and len(n) < 60 and n not in names and not n.startswith(skip):
            names.append(n)
        if len(names) >= limit:
            break
    return names


def first_quote(wt):
    m = re.search(r"\{\{Quote\s*\n?\|([^|}]+)", wt)
    return clean(m.group(1))[:200] if m else ""


def record(group, asked, page):
    wt = page["wikitext"]
    rec = {"title": page["title"], "group": group,
           "url": "https://blackclover.fandom.com/wiki/" + urllib.parse.quote(page["title"].replace(" ", "_")),
           "infobox": infobox(wt), "lead": lead(wt), "sections": sections(wt)}
    if group == "characters":
        rec["abilities"] = abilities(wt)
        rec["quote"] = first_quote(wt)
    if group == "arcs":
        story = clean(nihongo(section_text(wt, "Storyline")))
        story = re.sub(r"^=+.*?=+$", "", story, flags=re.M)
        rec["storyline"] = re.sub(r"\s*\n+\s*", " ", story)[:1500]
    return rec


def main():
    RAW.mkdir(exist_ok=True); DATA.mkdir(exist_ok=True)
    all_recs, missing = {}, []
    for group, titles in PAGES.items():
        todo = [t for t in titles if REFRESH or not (RAW / f"{slug(t)}.json").exists()]
        fetched = fetch_batch(todo) if todo else {}
        for t, p in fetched.items():
            if p is None:
                missing.append(t)
            else:
                (RAW / f"{slug(t)}.json").write_text(json.dumps(p, ensure_ascii=False), encoding="utf-8")
        recs = []
        for t in titles:
            f = RAW / f"{slug(t)}.json"
            if f.exists():
                recs.append(record(group, t, json.loads(f.read_text(encoding="utf-8"))))
        (DATA / f"{group}.json").write_text(json.dumps(recs, ensure_ascii=False, indent=1), encoding="utf-8")
        all_recs[group] = recs
        print(f"{group:12s} {len(recs):3d} records")
    if missing:
        print("MISSING:", ", ".join(missing))
    return all_recs


if __name__ == "__main__":
    main()
