"""Tarnhollow ground: height function, layout, baked control map (path, cobble, occlusion, sun).
Game coordinates here: x east, z south, y up. Blender = (x, -z, y)."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *

HALF = 66.0
SUN = norm(arr(-.52, .62, .58))      # direction TO the sun in game space: low from the south-west, over the lake
STREAM = [(60, -36), (46, -24), (34, -12), (27, 0), (21, 11), (12, 21), (-2, 28), (-16, 31), (-34, 34)]
PATHS = [[(-21, 7), (-12, 5.5), (-4, 3), (0, 0)], [(0, 0), (-2, -7), (-4, -14)], [(0, 0), (6, 4.5), (12, 8), (15.6, 9.7)], [(25.0, 14.6), (30, 18.5), (37, 26)], [(0, 0), (6, -2), (10, -4.5)],
         [(-4, 3), (-3, 9), (0, 14.5)], [(-9, 5), (-11, -1), (-11, -4)], [(4, 3), (7, 10), (6.5, 15)], [(-4, 3), (-9, 9), (-11, 11)], [(-4, -14), (-10, -13), (-16, -14)], [(37, 26), (46, 33), (56, 38), (66, 40)]]

# kind, x, z, yaw degrees (0 faces south/+z... models face -Y in Blender = +Z in game)
BUILDINGS = [("house_round", -12.5, -6.5, 60), ("house_double", -13.5, 13.0, 140), ("house_long", 0.0, 18.6, 180), ("foundry", 14.5, -8.5, -38), ("house_tower", 9.5, 18.0, 205),
             ("house_small", -18.8, -15.5, 75), ("house_round", 5.5, -15.5, -12), ("house_small", -21.5, 17.5, 110)]
TOWER = (-4.0, -21.5)
BRIDGE = (20.3, 12.2, -27.0)
STONES = (39.0, 28.0)
WILLOWS = [("willow_a", -22.0, 1.5, 0), ("willow_b", 14.5, 13.5, 80), ("willow_a", -10.0, 25.0, 200), ("willow_b", 27.5, -13.0, 120), ("willow_a", -15.5, -25.0, 40), ("willow_b", 27.0, 23.5, 10)]


def seg_dist(px, pz, line):
    """Distance from points to a polyline (vectorised)."""
    d = np.full(np.shape(px), 1e9)
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        vx, vz = bx - ax, bz - az
        t = np.clip(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz), 0, 1)
        d = np.minimum(d, np.hypot(px - ax - vx * t, pz - az - vz * t))
    return d


def curve(line, n=60):
    c = catmull(np.array(line, float), n)
    return [tuple(p) for p in c]


STREAM_C = curve(STREAM)
PATHS_C = [curve(p, 20) for p in PATHS]


def shore(z):
    return -24.5 + 2.2 * np.sin(z * .11 + .6) + 1.4 * np.sin(z * .27 + 2)


def sm(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def _vn(x, z, s, seed):
    r = np.random.default_rng(seed).random((64, 64))
    u, v = x / s + 200, z / s + 200
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    f, g = sm(u - i), sm(v - j)
    a, b, c, d = r[j % 64, i % 64], r[j % 64, (i + 1) % 64], r[(j + 1) % 64, i % 64], r[(j + 1) % 64, (i + 1) % 64]
    return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g - .5


def height(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float)
    h = 1.55 + _vn(x, z, 9, 1) * .8 + _vn(x, z, 3.5, 2) * .22
    # gentle fall to the lake
    h += np.clip((x + 24) / 60, 0, 1) * 1.1
    # rim hills north, east and south
    e = np.maximum.reduce([(x - 50) / 14, (-z - 38) / 20, (z - 44) / 18])
    west = sm((x + 30) / 14)
    hills = sm(e) * (9 + 7 * _vn(x, z, 15, 3) + 2.2 * _vn(x, z, 5, 4)) * west
    gap = np.exp(-((z - 39) / 5.5) ** 2) * sm((x - 40) / 8)          # east road leaves through a notch
    h += hills * (1 - .92 * gap)
    # flats
    def pad(px, pz, r, y, soft=5.0):
        nonlocal h
        k = 1 - sm((np.hypot(x - px, z - pz) - r) / soft)
        h = h * (1 - k) + y * k
    pad(0, 0, 8.0, 1.60)
    pad(TOWER[0], TOWER[1], 6.4, 3.30, 8.0)
    for kind, bx, bz, _ in BUILDINGS:
        pad(bx, bz, 4.6 if kind != "foundry" else 5.6, 1.62 + (.35 if bz < -10 else 0), 3.0)
    pad(9.0, -3.5, 2.5, 1.62, 3)
    pad(STONES[0], STONES[1], 10.5, 2.55, 6.0)
    # stream channel
    d = seg_dist(x, z, STREAM_C)
    k = 1 - sm((d - 1.3) / 3.4)
    h = h * (1 - k) + (-.75) * k
    # lake
    s = shore(z) - x
    k = sm((s + 2.5) / 9.0)
    h = h * (1 - k) + (-2.6) * k
    # level the road onto the bridge abutments
    ca, sa = math.cos(math.radians(-BRIDGE[2])), math.sin(math.radians(-BRIDGE[2]))
    for sgn in (-1, 1):
        ex, ez = BRIDGE[0] + sgn * ca * 5.3, BRIDGE[1] + sgn * sa * 5.3
        k = 1 - sm((np.hypot(x - ex, z - ez) - 2.0) / 4.2)
        h = h * (1 - k) + 1.66 * k
    return h


def terrain_part(n=104):
    """Grid mesh; vertex colour carries grass tint variation, control map does the rest."""
    t = np.linspace(-1, 1, n + 1)
    g = np.sign(t) * (np.abs(t) ** 1.12) * HALF
    X, Z = np.meshgrid(g, g)
    Y = height(X, Z)
    V = np.stack([X.ravel(), -Z.ravel(), Y.ravel()], 1)
    F = []
    m = n + 1
    for j in range(n):
        for i in range(n):
            a = j * m + i
            q = (a, a + m, a + m + 1, a + 1)
            if max(Y.ravel()[list(q)]) < -2.55:
                continue
            F.append(q)
    UV = np.stack([(X.ravel() + HALF) / (2 * HALF), 1 - (Z.ravel() + HALF) / (2 * HALF)], 1)
    e = .05
    N = norm(np.stack([-(height(X + e, Z) - height(X - e, Z)).ravel() / (2 * e), (height(X, Z + e) - height(X, Z - e)).ravel() / (2 * e), np.ones(X.size)], 1))
    c1, c2, c3 = P.GRASS, P.hx("AEB46E"), P.hx("6F8F61")
    v = _vn(X, Z, 11, 7).ravel() + .5
    w = _vn(X, Z, 4, 8).ravel() + .5
    p = Part(V, F, UV, c1, 0, N=N)
    for i in range(len(V)):
        p.C[i, :3] = P.mix(P.mix(c1, c2, float(v[i])), c3, float(w[i]) * .6)
    used = sorted({i for f in F for i in f})
    mp = {a: b for b, a in enumerate(used)}
    p.V, p.UV, p.C, p.L, p.AO, p.N = p.V[used], p.UV[used], p.C[used], p.L[used], p.AO[used], p.N[used]
    p.W = [{} for _ in used]
    p.F = [tuple(mp[i] for i in f) for f in F]
    return p


def bake_control(path, occluder, R=1024):
    """R path, G cobble, B ambient occlusion, A sun visibility (soft)."""
    from mathutils.bvhtree import BVHTree
    from PIL import Image, ImageFilter
    px = (np.arange(R) + .5) / R * 2 * HALF - HALF
    X, Z = np.meshgrid(px, px)
    Y = height(X, Z)
    wob = _vn(X, Z, 1.7, 11) * 1.1 + _vn(X, Z, .6, 12) * .5
    path_ = np.zeros((R, R))
    for q in PATHS_C:
        path_ = np.maximum(path_, 1 - sm((seg_dist(X, Z, q) + wob * .7 - 1.05) / .7))
    plaza = 1 - sm((np.hypot(X, Z) + wob * .9 - 6.6) / .5)
    tw = 1 - sm((np.hypot(X - TOWER[0], Z - TOWER[1]) + wob * .7 - 5.6) / .5)
    ring = np.abs(np.hypot(X - STONES[0], Z - STONES[1]) - 6.0)
    st = (1 - sm((ring + wob * .5 - .55) / .4)) * .9
    cob = np.maximum.reduce([plaza, tw, st])
    fd = 1 - sm((np.hypot(X - 14.5, Z + 8.5) + wob - 6.2) / 1.2)
    path_ = np.maximum(path_, fd) * (1 - cob)
    tree = BVHTree.FromPolygons([tuple(v) for v in occluder.V], occluder.F)
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree as _B  # noqa: F401
    sunb = Vector((SUN[0], -SUN[2], SUN[1]))
    H = R // 2
    hp = (np.arange(H) + .5) / H * 2 * HALF - HALF
    sun, ao = np.ones((H, H)), np.ones((H, H))
    dirs = []
    for i in range(7):
        a = i * 2.39996
        zz = .35 + .6 * i / 7
        s = math.sqrt(1 - zz * zz)
        dirs.append(Vector((math.cos(a) * s, math.sin(a) * s, zz)))
    HX, HZ = np.meshgrid(hp, hp)
    HY = height(HX, HZ)
    near = np.zeros((H, H), bool)
    lo = occluder.V
    # only texels near geometry need ambient rays
    cell = np.zeros((67, 67), bool)
    ci = np.clip(((lo[:, 0] + HALF) / 2).astype(int), 0, 66)
    cj = np.clip(((-lo[:, 1] + HALF) / 2).astype(int), 0, 66)
    cell[cj, ci] = True
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            near |= np.roll(np.roll(cell, dj, 0), di, 1)[np.clip(((HZ + HALF) / 2).astype(int), 0, 66), np.clip(((HX + HALF) / 2).astype(int), 0, 66)]
    for j in range(H):
        for i in range(H):
            o = Vector((HX[j, i], -HZ[j, i], max(HY[j, i], 0) + .05))
            if tree.ray_cast(o, sunb, 60)[0] is not None:
                sun[j, i] = 0
            if near[j, i]:
                k = 0.0
                for d in dirs:
                    t = tree.ray_cast(o, d, 2.6)
                    if t[0] is not None:
                        k += 1 - t[3] / 2.6 * .6
                ao[j, i] = 1 - .85 * k / 7
    up = lambda a, b: np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((R, R), Image.BICUBIC).filter(ImageFilter.GaussianBlur(b))).astype(float) / 255
    out = np.stack([path_, cob, up(ao, 2.5), up(sun, 1.6)], -1)
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), "RGBA").save(path, optimize=True)
    # ground height for the water shader: -2..1 m mapped to 0..1
    Image.fromarray((np.clip((HY + 2) / 3, 0, 1) * 255).astype(np.uint8)).save(path.replace("ground_control", "shore_map"), optimize=True)
    print("[bake]", path)


def vista():
    """Far hills and the opposite shore with its own small bell towers. Never reached, always hazy."""
    ps = []
    for k, (rad, hh, col, seed) in enumerate(((98, 15, P.hx("6F9088"), 1), (128, 28, P.hx("82A09E"), 2), (165, 46, P.hx("9DB4B8"), 3))):
        n = 72
        a = np.arange(n) / n * 2 * PI
        r = np.random.default_rng(seed)
        amp = np.zeros(n)
        for f in (3, 5, 8, 13, 21):
            amp += np.sin(a * f + r.uniform(0, 6.28)) / f ** .75
        amp = (amp - amp.min()) / (amp.max() - amp.min())
        lake = np.exp(-((np.arctan2(np.sin(a - PI), np.cos(a - PI))) / .55) ** 2)
        h = hh * (.25 + .75 * amp) * (1 - (.72 if k == 0 else .35) * lake)
        R = [[(math.cos(t) * rad * 1.02, math.sin(t) * rad * 1.02, -4) for t in a], [(math.cos(t) * rad, math.sin(t) * rad, y * .55) for t, y in zip(a, h)], [(math.cos(t) * rad * 1.06, math.sin(t) * rad * 1.06, y) for t, y in zip(a, h)]]
        p = loft(np.array(R), color=col)
        s = p.normals()[n // 2]
        if np.dot(s[:2], p.V[n // 2][:2]) > 0:
            p.flip()
            p.N = None
        ps.append(p)
    for ang, s in ((176, 1.0), (186, .7), (164, .55)):
        x, y = math.cos(math.radians(ang)) * 92, math.sin(math.radians(ang)) * 92
        t = merge([revolve([(1.1, -2), (.9, 7), (1.7, 7.2), (1.2, 8.4), (.8, 9.6), (.1, 10.6), (.0005, 12)], 8, color=P.hx("5E857F")), revolve([(2.2, -2), (2.2, 2.0), (3.0, 2.2), (2.0, 3.6), (.9, 4.6), (.0005, 5)], 8, color=P.hx("6C948C")).move(5, 1, 0),
                   ellipsoid((0, -.4, 7.0), (.55, .55, .6), 4, 6, color=P.GLASS_WARM, layer=P.L_GLOW)])
        ps.append(t.scale(s * 1.15).move(x, y, 0))
    return merge(ps)


PI = math.pi
