"""Hushling: a tall sheaf of drowned reeds with a blank bone mask. It swallows sound and colour."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *
from lib.rig import Skeleton

HEAD_O = arr(0, -.050, 1.50)
HEAD_H = .30
SK = Skeleton(dict(
    hips=(.010, .980), spine=(.010, 1.07), chest=(.020, 1.20), upperchest=(.020, 1.33), neck=(.000, 1.460), head=(-.020, 1.530), headlen=.30,
    clav=(.022, .010, 1.415), shoulder=(.150, .020, 1.405), elbow=(.272, .040, 1.080), wrist=(.372, .000, .760), handlen=.230, palm=.030, sock=.50,
    hip=(.080, .010, .945), knee=(.092, -.004, .510), ankle=(.098, .020, .090), toe=(.102, -.110, .026)),
    extra=[("Hood", "Head", (0, .02, 1.80), (0, .10, 2.05))])
HD = {"Head": 1.0}
rng = np.random.default_rng(7)


def reed(p0, p1, wd, W, bow, col, out, n=5, twist=0.0, tip=None):
    """One flat reed blade with a centre crease."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    o = norm(np.asarray(out, float))
    t = np.linspace(0, 1, n)
    c = p0 + (p1 - p0) * t[:, None] + o * (np.sin(t * math.pi * .8) * bow)[:, None]
    T = norm(np.gradient(c, axis=0))
    S = norm(np.cross(o, T))
    w = wd * np.interp(t, [0, .2, .7, 1], [.7, 1, .85, .06])
    R = np.array([[c[i] - S[i] * w[i], c[i] + o * w[i] * .45, c[i] + S[i] * w[i]] for i in range(n)])
    p = loft(R, closed=False, color=col, layer=P.L_REED, W=W)
    p.UV = np.array([(j / 2, i / (n - 1)) for i in range(n) for j in range(3)])
    dark = P.shade(tip or col, .62)
    p.C[:, :3] = [P.mix(col, dark, (i // 3) / (n - 1)) for i in range(n * 3)]
    s = sum(np.dot(np.cross(p.V[f[1]] - p.V[f[0]], p.V[f[2]] - p.V[f[0]]), o) for f in p.F)
    if s < 0:
        p.flip()
        p.N = None
    q = p.copy()
    q.N = p.normals()
    return q


def build(_tex=None):
    ps = []
    UC, CH, SP, HI = {"UpperChest": 1.0}, {"Chest": 1.0}, {"Spine": 1.0}, {"Hips": 1.0}
    # dark core body
    rows = [(.93, 0, .010, .095, .080, .080, 2, HI), (1.05, 0, .010, .080, .070, .075, 2, SP), (1.20, 0, .015, .105, .085, .090, 2, CH), (1.33, 0, .020, .128, .090, .100, 2.2, UC), (1.42, 0, .018, .115, .070, .085, 2.2, UC), (1.48, 0, .0, .050, .050, .055, 2, UC)]
    ps.append(torso(rows, n=9, m=12, color=P.VOID))
    ps.append(limb([((0, .0, 1.44), .046, .046, UC), ((0, -.015, 1.56), .052, .056, HD)], n=3, m=8, color=P.VOID))
    # hood interior: deep void behind the mask
    ps.append(ellipsoid((0, -.005, 1.665), (.128, .135, .185), 8, 14, color=P.VOID, W=HD))
    # --- mask: tall shallow shield, slight inward dish, rolled rim, one hairline crack ---
    n, m = 9, 22
    R = []
    for i in range(n):
        t = i / (n - 1)
        row = []
        for j in range(m):
            a = 2 * math.pi * j / m
            s, c = math.sin(a), math.cos(a)
            wx = .104 * (1 - .22 * max(0, -c) ** 2 + .04 * c)
            x, z = s * wx * t, c * .168 * t + (.010 if c > 0 else 0) * t
            y = -.150 + .050 * t ** 3 + .010 * math.cos(t * math.pi) + .022 * (x / .104) ** 2 + (-.007 if i == n - 2 else 0)
            y -= .010 * math.exp(-(x / .016) ** 2) * math.exp(-((z - .005) / .055) ** 2)   # faint nose ridge, no features
            row.append((x, y, 1.660 + z))
        R.append(row)
    mask = loft(np.array(R), color=P.BONE, W=HD)
    fix_out(mask, (0, .2, 1.66))
    for i in range(len(mask.V)):
        if i // (m + 1) == n - 1:
            mask.C[i, :3] = P.shade(P.BONE, .62)
    mask.paint(lambda v, c: P.mix(c, P.hx("B9AF9C"), .45 * float(smooth((1.60 - v[2]) / .10))))
    ps.append(mask)
    crack = tube([(.030, -.1475, 1.775), (.022, -.1545, 1.740), (.034, -.1530, 1.715), (.026, -.1580, 1.690)], [.0014, .0022, .0018, .0006], m=4, color=P.shade(P.VOID, 1.2), W=HD, ref=(0, 1, 0))
    ps.append(crack)
    # --- hood: reed sheaf bound with rope, splaying at the top ---
    HOOD = {"Hood": 1.0}
    for ring_i, (cnt, r0, z0, r1, z1, wd, col) in enumerate(((17, .155, 1.50, .070, 1.90, .034, P.REED_ASH), (13, .140, 1.58, .055, 1.93, .032, P.shade(P.REED_ASH, .85)))):
        for k in range(cnt):
            a = math.radians(38 + (360 - 76) * k / (cnt - 1)) if ring_i == 0 else math.radians(46 + (360 - 92) * k / (cnt - 1))
            s, c = math.sin(a), -math.cos(a)
            j = rng.uniform(-.02, .02)
            ps.append(reed((s * r1, .035 + c * r1, z1), (s * r0 * 1.02, .005 + c * r0 * 1.04, z0 + j), wd, HD, .055, P.shade(col, rng.uniform(.88, 1.1)), (s, c, .15), n=5))
    # brow reeds frame the mask
    for x, dz in ((-.075, .0), (-.045, .035), (-.015, .05), (.015, .05), (.045, .035), (.075, .0)):
        ps.append(reed((x * .7, -.030, 1.915), (x * 1.35, -.150, 1.780 + dz), .024, HD, .030, P.shade(P.REED_ASH, rng.uniform(.85, 1.05)), (x * 3, -1, .4), n=4))
    ps.append(revolve([(.060, 1.885), (.078, 1.892), (.080, 1.905), (.078, 1.918), (.060, 1.925)], 12, color=P.ROPE, layer=P.L_CLOTH, W=mixw(HD, HOOD, .5), uvs=(8, 8)).move(0, .035, 0))
    for k in range(13):
        a = 2 * math.pi * k / 13 + rng.uniform(-.1, .1)
        s, c = math.sin(a), math.cos(a)
        ln = rng.uniform(.16, .30)
        ps.append(reed((s * .045, .035 + c * .045, 1.905), (s * .125, .075 + c * .125, 1.905 + ln), .021, HOOD, -.012, P.shade(P.REED_ASH, rng.uniform(.9, 1.15)), (s, c, .1), n=4))
    # cattails standing in the sheaf
    for a, ln in ((.6, .36), (2.5, .42), (4.4, .33)):
        s, c = math.sin(a), math.cos(a)
        b = arr(s * .02, .035 + c * .02, 1.90)
        t = arr(s * .075, .085 + c * .06, 1.90 + ln)
        ps.append(tube([b, (b + t) / 2, t], .0045, m=4, color=P.REED_DARK, W=HOOD, ref=(0, 1, 0)))
        d = norm(t - b)
        ps.append(limb([(t - d * .085, .015, .015, HOOD), (t - d * .015, .0155, .0155, HOOD)], n=3, m=7, ref=(0, 1, 0), rnd0=True, rnd1=True, color=P.hx("5A3E31")))
    # --- cloak: three overlapping tiers, shoulders to shins ---
    def cw(v):
        z = v[2]
        s = float(smooth(np.clip(v[0] / .16, -1, 1) * .5 + .5))
        if z > 1.10:
            return mixw(mixw(HI, CH, float(smooth((z - 1.10) / .10))), UC, float(smooth((z - 1.22) / .10)))
        k = .62 * float(smooth(np.clip((1.0 - z) / .45, 0, 1)))
        return {"Hips": 1 - k, "LeftUpperLeg": k * s * .7, "RightUpperLeg": k * (1 - s) * .7, "LeftLowerLeg": k * s * .3, "RightLowerLeg": k * (1 - s) * .3}
    tiers = ((15, .050, .050, 1.530, .150, .135, 1.33, .036, P.shade(P.REED_ASH, 1.08), .3), (21, .085, .078, 1.475, .235, .200, .985, .046, P.REED_ASH, 0), (19, .120, .100, 1.30, .245, .215, .63, .048, P.shade(P.REED_ASH, .82), .5), (17, .105, .095, 1.05, .225, .205, .30, .050, P.shade(P.REED_DARK, 1.05), 0))
    for cnt, rx0, ry0, z0, rx1, ry1, z1, wd, col, ph in tiers:
        for k in range(cnt):
            a = 2 * math.pi * (k + ph) / cnt
            s, c = math.sin(a), -math.cos(a)
            front = max(0, -c)
            if front > .93 and z0 < 1.2:
                continue   # parted at the front so the legs read
            j = rng.uniform(-.07, .06)
            q = reed((s * rx0, .012 + c * ry0, z0), (s * rx1 * rng.uniform(.93, 1.08), .015 + c * ry1, z1 + j), wd, HI, .050, P.shade(col, rng.uniform(.84, 1.14)), (s, c, .1), n=6)
            q.weight(cw)
            ps.append(q)
    # rope sash with a dead, clapperless bell
    ps.append(limb([(arr(.150 * math.sin(a), .012 - .135 * math.cos(a), 1.075 + .02 * math.sin(a)), .013, .013, {"Spine": .5, "Hips": .5}) for a in np.linspace(0, 2 * math.pi, 13)], n=17, m=5, ref=(0, 0, 1), color=P.ROPE, layer=P.L_CLOTH))
    db = revolve([(.030, 0), (.040, -.002), (.030, .026), (.024, .052), (.012, .066), (.0005, .068)], 10, color=P.shade(P.VERDIGRIS_DARK, .7), layer=P.L_METAL, W=HI)
    ps.append(db.move(-.095, -.150, .985))
    ps.append(tube([(-.095, -.150, 1.05), (-.080, -.135, 1.075)], .004, m=4, color=P.ROPE, W=HI))
    for S, sx in (("Left", 1), ("Right", -1)):
        H = SK.head
        a, e, r = H[S + "UpperArm"], H[S + "LowerArm"], H[S + "Hand"]
        f = getattr(SK, S.lower() + "_hand")
        UA, LA, HN, FG = {S + "UpperArm": 1.0}, {S + "LowerArm": 1.0}, {S + "Hand": 1.0}, {S + "Fingers": 1.0}
        d2 = norm(r - e)
        arm = limb([(arr(.085 * sx, .02, 1.395), .045, .050, {"UpperChest": .6, S + "Shoulder": .4}), (a, .046, .048, {S + "Shoulder": .3, S + "UpperArm": .7}), ((a + e) / 2, .034, .035, UA), (e, .036, .038, {S + "UpperArm": .5, S + "LowerArm": .5}), ((e + r) / 2, .033, .033, LA), (r, .024, .023, {S + "LowerArm": .5, S + "Hand": .5})], n=15, m=9, color=P.WRAP, layer=P.L_CLOTH, uvs=(7, 7))
        for i in range(len(arm.V)):   # bandage banding
            arm.C[i, :3] = P.mix(P.WRAP, P.hx("8B8590"), .55 if (i // 10) % 3 == 0 else 0)
        ps.append(arm)
        # forearm reed bundle flares toward the elbow
        for k in range(7):
            q = 2 * math.pi * k / 7
            o = f["g"] * math.cos(q) + f["n"] * math.sin(q)
            ps.append(reed(r - d2 * .02 + o * .024, e - d2 * .02 + o * .075, .021, LA, .012, P.shade(P.REED_ASH, rng.uniform(.8, 1.0)), o, n=4))
        # shoulder mantle reeds
        for k in range(6):
            q = math.radians(-65 + 26 * k)
            o = norm(arr(sx * math.cos(q), math.sin(q), .25))
            ps.append(reed(a + arr(-.045 * sx, 0, .055) + o * .02, a + arr(o[0] * .13, o[1] * .15, -.21 + rng.uniform(-.03, .03)), .037, mixw({S + "Shoulder": 1.0}, UA, .55), .045, P.shade(P.REED_ASH, rng.uniform(.92, 1.14)), o, n=5))
        ps.append(limb([(r - f["h"] * .01, .025, .022, HN), (r + f["h"] * .05, .034, .019, HN), (r + f["h"] * .10, .028, .017, HN)], n=5, m=8, ref=tuple(np.cross(f["h"], f["g"])), color=P.VOID, rnd1=True))
        for g, ln in ((.024, .92), (.0, 1.0), (-.024, .90)):   # three long bone fingers
            L = lambda x, y, z: r + f["h"] * x + f["g"] * y + f["n"] * z
            ps.append(limb([(L(.095, g, 0), .0110, .0110, HN), (L(.095 + .06 * ln, g * 1.5, -.006), .0100, .0100, FG), (L(.095 + .12 * ln, g * 1.7, .012), .0085, .0085, FG), (L(.095 + .185 * ln, g * 1.5, .055), .0020, .0020, FG)], n=7, m=6, ref=tuple(f["g"]), color=P.BONE, cap1=True))
        ps.append(limb([(L(.03, .026, .004), .010, .010, HN), (L(.075, .058, .018), .0088, .0088, HN), (L(.125, .062, .052), .0020, .0020, HN)], n=5, m=6, ref=tuple(f["n"]), color=P.BONE, cap1=True))
        UL, LL, FT, TO = {S + "UpperLeg": 1.0}, {S + "LowerLeg": 1.0}, {S + "Foot": 1.0}, {S + "Toes": 1.0}
        ps.append(limb([((.070 * sx, .010, .96), .060, .062, HI), ((.082 * sx, .006, .78), .052, .054, UL), ((.092 * sx, -.004, .51), .038, .041, {S + "UpperLeg": .5, S + "LowerLeg": .5}), ((.095 * sx, .012, .32), .036, .040, LL), ((.098 * sx, .020, .045), .027, .030, {S + "LowerLeg": .4, S + "Foot": .6})], n=11, m=9, color=P.shade(P.WRAP, .8), layer=P.L_CLOTH, uvs=(7, 7)))
        ps.append(limb([((.098 * sx, .050, .032), .024, .026, FT), ((.098 * sx, .0, .040), .032, .034, FT), ((.102 * sx, -.10, .026), .036, .022, mixw(FT, TO, .5)), ((.104 * sx, -.180, .012), .012, .008, TO)], n=7, m=8, ref=(0, 0, 1), color=P.VOID, rnd0=True, rnd1=True))
    p = bake_ao(merge(ps), rays=14, dist=.22, strength=.85)
    return p
