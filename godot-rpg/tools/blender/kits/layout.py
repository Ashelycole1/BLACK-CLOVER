"""Where everything in Tarnhollow goes. Writes layout.json, which tools/godot/build_tarnhollow.gd turns into scenes."""
import json
import math
import numpy as np
from kits import terrain as T

R = np.random.default_rng(42)


def y_at(x, z):
    return float(T.height(x, z))


def items():
    out = []

    def add(kind, x, z, yaw=0.0, s=1.0, y=None, group="props"):
        out.append(dict(kind=kind, x=round(float(x), 3), y=round(float(y_at(x, z) if y is None else y), 3), z=round(float(z), 3), yaw=round(float(yaw), 2), s=round(float(s), 3), group=group))
    for k, x, z, a in T.BUILDINGS:
        add(k, x, z, a, 1, None, "buildings")
    tx, tz = T.TOWER
    ty = y_at(tx, tz)
    add("bell_tower", tx, tz, 0, 1, ty, "buildings")
    add("bridge", T.BRIDGE[0], T.BRIDGE[1], T.BRIDGE[2], 1, 1.62, "buildings")
    add("jetty", -29.0, 7.0, 90, 1, .62, "buildings")
    add("rowboat", -30.5, 10.0, 70, 1, -.18)
    add("rowboat", -25.3, 15.5, 20, .95, -.12)
    # standing stones: a broken ring, tallest facing the village
    sx, sz = T.STONES
    for i, (k, a) in enumerate((("standing_stone_a", 215), ("standing_stone_b", 262), ("standing_stone_a", 308), ("standing_stone_b", 350), ("standing_stone_c", 40), ("standing_stone_b", 92), ("standing_stone_a", 135))):
        r = math.radians(a)
        add(k, sx + math.cos(r) * 8.6, sz + math.sin(r) * 8.6, -a - 90, 1.0 + .06 * (i % 3), None, "props")
    for x, z, a in ((-5.8, 5.6, 40), (5.6, 5.2, 130), (4.6, -5.8, 230), (-6.2, -4.6, 320), (13.2, 6.7, 150), (28.4, 19.6, 330), (-19.4, 8.8, 0), (-7.4, -14.6, 90)):
        add("lamp_post", x, z, a)
    # chime lines across the square and up the tower path
    poles = [((-6.6, 1.0), (-2.2, 7.6)), ((-2.2, 7.6), (5.2, 6.6)), ((5.8, -3.4), (.8, -9.4)), ((-6.6, 1.0), (-7.6, -7.0)), ((-.9, -9.4 - 4.6), (.8, -9.4))]
    seen = set()
    for a, b in poles:
        for p in (a, b):
            if p not in seen:
                seen.add(p)
                add("chime_pole", *p, 0)
        ya, yb = y_at(*a) + 3.35, y_at(*b) + 3.35
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        out.append(dict(kind="chime_line", x=(a[0] + b[0]) / 2, y=(ya + yb) / 2, z=(a[1] + b[1]) / 2, yaw=-math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])), pitch=math.degrees(math.atan2(yb - ya, d)), s=round(d / 8.0, 4), group="foliage"))
    for k, x, z, a, s in (("barrel", 11.2, .6, 0, 1), ("barrel", 11.9, .1, 40, .9), ("crate", 12.5, 1.0, 20, 1), ("mould_stack", 20.0, -10.8, 30, 1), ("mould_stack", 18.6, -3.6, 200, .9), ("crate", -2.6, 14.6, 10, .9), ("barrel", 3.6, 14.9, 0, 1),
                          ("barrel", -23.6, 9.2, 0, .95), ("crate", -23.9, 4.9, 30, 1), ("crate", -23.0, 4.5, 65, .75), ("signpost", 13.4, 10.3, -25, 1), ("signpost", -15.5, 7.6, 160, 1), ("barrel", -10.6, 9.6, 0, 1), ("barrel", 6.6, -11.9, 0, 1)):
        add(k, x, z, a, s)
    for k in range(5):
        add("fence", -17.6 + k * 0.35, 20.2 + k * 2.15, 81)
    for k in range(6):
        add("fence", 29.2 + k * 2.2, 14.8 + k * 1.1, -26)
    for k in range(4):
        add("fence", 8.4 + k * 2.2, -21.5 + k * .5, -12)
    for k, x, z, a in T.WILLOWS:
        add(k, x, z, a, 1, None, "trees")
    return out


def blocked(x, z, pad=0.0):
    for k, bx, bz, _ in T.BUILDINGS:
        r = dict(house_long=5.4, foundry=6.5, house_double=5.0).get(k, 3.3)
        if math.hypot(x - bx, z - bz) < r + pad:
            return True
    if math.hypot(x - T.TOWER[0], z - T.TOWER[1]) < 6.2 + pad or math.hypot(x, z) < 7.0 + pad:
        return True
    if abs((x - T.BRIDGE[0])) < 5.5 and abs(z - T.BRIDGE[1]) < 4:
        return True
    return any(float(T.seg_dist(np.array(x), np.array(z), p)) < 1.7 + pad for p in T.PATHS_C)


def scatter():
    """MultiMesh instances: kind -> [x, y, z, yaw, scale]."""
    S = dict(grass_tuft=[], flower_tuft=[], reeds=[], rock_a=[], rock_b=[], bush=[])

    def put(kind, x, z, s, y=None):
        S[kind].append([round(float(v), 3) for v in (x, y_at(x, z) if y is None else y, z, R.uniform(0, 360), s)])
    tries = 0
    while len(S["grass_tuft"]) < 2600 and tries < 40000:
        tries += 1
        x, z = R.uniform(-27, 50), R.uniform(-38, 44)
        if T._vn(np.array(x), np.array(z), 5, 21) < -.06 or blocked(x, z):
            continue
        y = y_at(x, z)
        if y < .55 or y > 6.0:
            continue
        put("grass_tuft", x, z, R.uniform(.8, 1.5))
    while len(S["flower_tuft"]) < 70:
        x, z = R.uniform(-24, 48), R.uniform(-34, 40)
        if T._vn(np.array(x), np.array(z), 7, 33) > .12 and not blocked(x, z) and .8 < y_at(x, z) < 4:
            put("flower_tuft", x, z, R.uniform(.9, 1.3))
    tries = 0
    solid = [i for i in items() if i["kind"] in ("barrel", "crate", "rowboat", "lamp_post", "jetty")]
    while len(S["reeds"]) < 85 and tries < 60000:
        tries += 1
        x, z = R.uniform(-31, 48), R.uniform(-34, 42)
        y = y_at(x, z)
        if -.75 < y < .18 and not (abs(z - 7) < 2.4 and x < -20) and abs(x - T.BRIDGE[0]) + abs(z - T.BRIDGE[1]) > 4.5 and all(math.hypot(x - i["x"], z - i["z"]) > 2.4 for i in solid):
            put("reeds", x, z, R.uniform(.75, 1.15), max(y, -.5))
    for kind, n in (("rock_a", 34), ("rock_b", 30)):
        while len(S[kind]) < n:
            x, z = R.uniform(-28, 56), R.uniform(-46, 52)
            y = y_at(x, z)
            near_water = -.5 < y < .7
            if blocked(x, z, .6) or y < -.6 or not (near_water or y > 4 or R.random() < .10):
                continue
            put(kind, x, z, R.uniform(.35, .9) if y < 4 else R.uniform(.8, 2.4))
    while len(S["bush"]) < 46:
        x, z = R.uniform(-24, 56), R.uniform(-48, 54)
        y = y_at(x, z)
        if blocked(x, z, .3) or y < 1.0 or (math.hypot(x - T.STONES[0], z - T.STONES[1]) < 10) or not (y > 3.2 or R.random() < .25):
            continue
        if any(math.hypot(x - i["x"], z - i["z"]) < 3.0 for i in items() if i["kind"] in ("barrel", "crate", "mould_stack", "lamp_post", "signpost")):
            continue
        put("bush", x, z, R.uniform(.9, 1.9))
    return S


def bounds():
    """Closed walkable outline (x, z); invisible walls follow it."""
    p = []
    for z in np.linspace(-34, 4.6, 12):
        p.append((float(T.shore(z)) - .3, z))
    p += [(-25.5, 5.6), (-34.3, 5.6), (-34.3, 8.4), (-25.5, 8.4)]
    for z in np.linspace(9.6, 30, 7):
        p.append((float(T.shore(z)) - .3, z))
    p += [(-20, 36), (-5, 42), (12, 45), (30, 46), (44, 45), (55, 43.0), (55.5, 34.5), (52, 24), (52, 8), (50, -8), (48, -22), (40, -34), (24, -40), (6, -41), (-10, -40)]
    return [[round(float(a), 2), round(float(b), 2)] for a, b in p]


def markers():
    sx, sz = T.STONES
    m = dict(spawn=(-18.5, 6.8), bram=(8.8, -2.6), bell=(T.TOWER[0], T.TOWER[1]), stones=(sx, sz), pin_jetty=(-32.6, 7.0), pin_tower=(-13.2, -27.0), pin_yard=(22.4, -7.4),
             hush_a=(sx - 1.5, sz - 3.2), hush_b=(sx + 3.6, sz + 1.0), hush_c=(sx - 2.4, sz + 3.6), respawn_stones=(28.5, 18.0), east_road=(54, 38.5))
    ys = dict(pin_jetty=.70)
    return {k: [round(float(v[0]), 3), round(ys.get(k, y_at(*v)), 3), round(float(v[1]), 3)] for k, v in m.items()}


def write(path):
    d = dict(half=T.HALF, sun=[float(v) for v in T.SUN], items=items(), scatter=scatter(), bounds=bounds(), markers=markers())
    json.dump(d, open(path, "w"), separators=(",", ":"))
    print("[layout]", len(d["items"]), "items;", {k: len(v) for k, v in d["scatter"].items()})
    return d
