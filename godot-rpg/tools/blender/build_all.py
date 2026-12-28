"""Generate every GLB and texture. Run with the bpy module (python build_all.py) or Blender (blender -b -P build_all.py).
Optional arguments pick stages: textures characters kits terrain"""
import importlib
import json
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np  # noqa: E402
from lib import bl, meshkit  # noqa: E402
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
A = lambda *p: os.path.join(ROOT, "assets", *p)
REPORT = {}


def characters():
    from characters import clips
    os.makedirs(A("characters", "textures"), exist_ok=True)
    for name in ("maren", "bram", "hushling"):
        bl.reset()
        m = importlib.import_module("characters." + name)
        part = m.build(A("characters", "textures"))
        arm = bl.armature(name.capitalize(), m.SK)
        ob = bl.mesh_object(name + "_body", part, "Character_" + name, m.SK, arm)
        C = clips.CLIPS[name]()
        for cn, (ln, fn, loop) in C.items():
            bl.bake_clip(arm, m.SK, cn + ("-loop" if loop else ""), ln, fn)
        arm.animation_data.action = None
        bl.export(A("characters", name + ".glb"), [arm, ob], anims=True)
        REPORT[name] = dict(tris=part.tris(), bones=len(m.SK.order), clips={k: v[0] for k, v in C.items()})
    bl.reset()
    from characters import weapon
    p = weapon.build()
    bl.export(A("characters", "bell_hammer.glb"), [bl.mesh_object("bell_hammer", p, "Character_hammer")])
    REPORT["bell_hammer"] = dict(tris=p.tris())


def kits():
    from kits import buildings, props
    for K, mat, sub in ((buildings.KIT, "Kit", "buildings"), (props.KIT, "Kit", "props"), (props.FOLIAGE, "Foliage", "foliage")):
        for name, fn in K.items():
            bl.reset()
            p = fn()
            mt = "Foliage" if name == "chime_line" else mat
            bl.export(A("environment", sub, name + ".glb"), [bl.mesh_object(name, p, mt)])
            REPORT[name] = dict(tris=p.tris())


def terrain():
    from kits import buildings, props, terrain as T, layout
    out = A("environment", "tarnhollow")
    os.makedirs(out, exist_ok=True)
    d = layout.write(os.path.join(out, "layout.json"))
    # occluders for the ground bake
    meshkit_ao = meshkit.bake_ao
    cache, ps = {}, []
    K = {**buildings.KIT, **props.KIT, **props.FOLIAGE}
    nob = lambda p, **k: p
    buildings.bake_ao = props.bake_ao = nob
    for it in d["items"]:
        if it["kind"] in ("chime_line", "rowboat"):
            continue
        if it["kind"] not in cache:
            cache[it["kind"]] = K[it["kind"]]()
        q = cache[it["kind"]].copy()
        if it["kind"].startswith("willow"):     # thin curtains cast dappled, not solid, shade
            q.F = [f for i, f in enumerate(q.F) if len(f) != 4 or i % 3 == 0 or q.C[f[0], 3] == 0]
        q.scale(it["s"]).rotate((0, 0, 1), it["yaw"]).move(it["x"], -it["z"], it["y"])
        ps.append(q)
    for kind in ("rock_a", "rock_b", "bush"):
        b = K[kind]()
        for x, y, z, yaw, s in d["scatter"][kind]:
            ps.append(b.copy().scale(s).rotate((0, 0, 1), yaw).move(x, -z, y))
    buildings.bake_ao = props.bake_ao = meshkit_ao
    g = T.terrain_part()
    T.bake_control(os.path.join(out, "ground_control.png"), meshkit.merge(ps + [g.copy().move(0, 0, -.12)]))
    bl.reset()
    bl.export(os.path.join(out, "terrain.glb"), [bl.mesh_object("terrain", g, "Terrain")])
    REPORT["terrain"] = dict(tris=g.tris())
    bl.reset()
    v = T.vista()
    bl.export(os.path.join(out, "vista.glb"), [bl.mesh_object("vista", v, "Vista")])
    REPORT["vista"] = dict(tris=v.tris())


def textures():
    from kits import textures as X
    X.build(A("shared", "textures"))


if __name__ == "__main__":
    st = [a for a in sys.argv[1:] if a in ("textures", "characters", "kits", "terrain")] or ["textures", "characters", "kits", "terrain"]
    for s in st:
        globals()[s]()
    rp = os.path.join(ROOT, "assets", "build_report.json")
    old = json.load(open(rp)) if os.path.exists(rp) else {}
    old.update(REPORT)
    json.dump(dict(sorted(old.items())), open(rp, "w"), indent=1)
