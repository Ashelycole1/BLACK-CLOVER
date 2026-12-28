"""Maren Tove, bell-founder's apprentice. Hero. About 1.66 m, 6.4 heads."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *
from lib.rig import Skeleton
from lib.face import Head, paint_face, ear

HEAD_O = arr(0, -.012, 1.418)
HEAD_H = .258
ROWS = [(0, .012, .070, -.035, 2.0), (.05, .034, .081, -.004, 2.0), (.14, .0500, .086, .030, 2.0), (.27, .0675, .088, .062, 2.1),
        (.42, .0775, .0855, .087, 2.25), (.58, .0805, .088, .098, 2.2), (.74, .0790, .086, .100, 2.1), (.88, .0640, .069, .082, 2.0),
        (.965, .0380, .040, .048, 2.0), (1.0, .0005, .001, .001, 2.0)]

SK = Skeleton(dict(
    hips=(.004, .905), spine=(.004, .985), chest=(.008, 1.10), upperchest=(.010, 1.215), neck=(.012, 1.345), head=(.002, 1.425), headlen=.24,
    clav=(.022, .006, 1.318), shoulder=(.138, .012, 1.312), elbow=(.262, .020, 1.112), wrist=(.374, .004, .930), handlen=.150, palm=.026, sock=.60,
    hip=(.078, .004, .872), knee=(.090, -.006, .478), ankle=(.096, .012, .092), toe=(.102, -.108, .028)),
    extra=[("Braid1", "Head", (0, .098, 1.455), (0, .118, 1.33)), ("Braid2", "Braid1", (0, .118, 1.33), (0, .122, 1.19)),
           ("Braid3", "Braid2", (0, .122, 1.19), (0, .118, 1.02)),
           ("Scarf1", "UpperChest", (.055, .085, 1.36), (.085, .125, 1.22)), ("Scarf2", "Scarf1", (.085, .125, 1.22), (.098, .135, 1.05))])

w = lambda **k: k
HD = {"Head": 1.0}
head = Head(HEAD_O, HEAD_H, ROWS, scale=1.07)

FACE = dict(
    skin=P.SKIN, blush=P.hx("F0896F"), freckle=P.hx("C9805F"),
    freckles=[(.040, .325), (.049, .345), (.056, .318), (.046, .298), (.010, .335), (.061, .342)],
    line=P.hx("3B1E1C"), line_soft=P.hx("B4694F"), line_mouth=P.hx("8E3F35"), nose_z=.285,
    eye=dict(x=.0365, z=.435, w=.0200, h=.0195, iris=P.hx("2F9A8C"), iris_dark=P.hx("123F46"), iris_light=P.hx("A6E3B4"), iris_r=.74, lash=1.15, look=-.06),
    brow=dict(pts=[(.0140, .602), (.028, .614), (.045, .604), (.060, .572)], w=[1.6, 2.6, 2.1, .6], color=P.HAIR_DARK),
    mouth=dict(pts=[(-.0125, .158), (-.006, .150), (.003, .150), (.0145, .166)], w=[.6, 1.6, 1.6, .5], under=[(-.004, .112), (0, .109), (.004, .112)]))


def hp(az, z, off):
    """Hair guide point around the skull; z below 0 hangs free using cheek dimensions."""
    if z >= .30:
        p = head.at(az, z, off)
        p[2] += .026 * float(smooth((z - .62) / .38))   # crown volume
        return p
    p = head.at(az, max(z, 0) if abs(az) > 110 else .30, off)
    p[2] = HEAD_O[2] + z * HEAD_H
    return p


def lock(path, width, thick=.012, tip=P.HAIR_DARK, n=9, W=HD, color=P.HAIR, **k):
    pts = [hp(*q) for q in path]
    c = HEAD_O + arr(0, .006, HEAD_H * .5)
    out = [norm(p - c) for p in pts]
    return clump(pts, width, thick, out, n=n, W=W, tip=tip, color=color, **k)


def plait(ctrl, amp, r, turns, n=34, W=None, ref=(0, 1, 0), taper=None, color=P.HAIR, m=6, dark=P.HAIR_DARK):
    """Three-strand braid along a guide curve."""
    c = catmull(ctrl, n)
    T, S, U = frames(c, ref)
    tp = np.ones(n) if taper is None else catmull(np.array(taper, float)[:, None], n)[:, 0]
    parts = []
    for s in range(3):
        ph = np.arange(n) / (n - 1) * turns * 2 * np.pi + s * 2 * np.pi / 3
        pts = c + S * (np.sin(ph) * amp * tp)[:, None] + U * (np.sin(2 * ph) * amp * .48 * tp)[:, None]
        ww = [W(i / (n - 1)) for i in range(n)] if callable(W) else [W] * n
        q = limb([(p, r * a * 1.12, r * a, x) for p, a, x in zip(pts, tp, ww)], n=n, m=m, ref=ref, color=color, layer=P.L_HAIR, cap0=True, cap1=True)
        up = np.repeat(np.sin(2 * ph), m + 1)
        for i in range(len(up)):
            q.C[i, :3] = P.mix(dark, color, float(np.clip(.62 + .5 * up[i], 0, 1)))
        parts.append(q)
    return merge(parts)


def hair():
    ps = []
    # scalp shell with a real hairline
    def line(az):
        a = abs((az + 180) % 360 - 180)
        return float(np.interp(a, [0, 25, 48, 62, 78, 96, 120, 150, 180], [.80, .79, .73, .60, .54, .50, .22, .13, .11]))
    azs = np.linspace(-180, 180, 37)[:-1]
    R = []
    for i, t in enumerate(np.linspace(0, 1, 11)):
        R.append([hp(a, max(.30, line(a) + (1 - line(a)) * t) if False else line(a) + (1 - line(a)) * t, .006 + .012 * math.sin(math.pi * min(1, t * 1.1) * .5)) for a in azs])
    cap = loft(np.array(R), color=P.HAIR, layer=P.L_HAIR, W=HD, cap1=True)
    cap.UV = np.stack([cap.UV[:, 0] * 14, 1 - (cap.V[:, 2] - HEAD_O[2]) / HEAD_H], 1)
    cap.paint(lambda v, c: P.mix(P.HAIR_DARK, c, float(np.clip((v[2] - HEAD_O[2]) / HEAD_H * 1.6 - .1, 0, 1))))
    ps.append(cap)
    # fringe: parted on her right, sweeping to her left; uneven lengths
    F = [(-14, [(-10, .97, .020), (-20, .86, .028), (-30, .70, .025), (-38, .555, .014)], .021),
         (-4, [(-6, .98, .020), (-6, .87, .032), (-9, .72, .030), (-15, .575, .018)], .020),
         (6, [(2, .98, .020), (9, .88, .033), (12, .73, .032), (9, .60, .020)], .022),
         (18, [(8, .98, .020), (22, .87, .032), (29, .71, .029), (30, .545, .015)], .023),
         (30, [(14, .97, .020), (36, .85, .029), (47, .68, .024), (52, .49, .012)], .022),
         (-30, [(-18, .96, .020), (-34, .84, .027), (-47, .67, .022), (-54, .50, .011)], .020)]
    for _, path, wd in F:
        ps.append(lock(path, [wd * .55, wd, wd * .86, .001], .011))
    # face-framing side locks, long and curved
    for sx, ln in ((1, -.34), (-1, -.20)):
        ps.append(lock([(50 * sx, .93, .018), (66 * sx, .76, .024), (74 * sx, .48, .020), (70 * sx, .16, .018), (60 * sx, ln, .014)], [.012, .022, .021, .015, .001], .013, n=12))
        ps.append(lock([(66 * sx, .90, .018), (84 * sx, .72, .023), (92 * sx, .44, .022), (94 * sx, .16, .018), (88 * sx, ln + .22, .010)], [.012, .022, .022, .014, .001], .012, n=11))
    # swept-back volume over the ears into the braid root
    for sx in (1, -1):
        for a0, z0, a1, wd in ((38, .985, 118, .030), (70, .93, 138, .030), (104, .80, 152, .027), (92, .56, 156, .022)):
            ps.append(lock([(a0 * sx, z0, .012), ((a0 * .55 + a1 * .45) * sx, z0 * .80 + .06, .024), (a1 * sx, z0 * .5 + .10, .024), (174 * sx, .17, .022)],
                           [.012, wd, wd * .95, .010], .014, n=10))
    for a, wd in ((180, .034), (154, .028), (-154, .028)):
        ps.append(lock([(a, .99, .010), (a, .82, .024), ((a + 180) / 2 if a > 0 else (a - 180) / 2, .50, .025), (180, .16, .020)], [.014, wd, wd, .012], .014, n=9))
    # flyaway tufts break the silhouette
    ps.append(lock([(4, .985, .012), (-2, 1.0, .040), (-26, .97, .058), (-44, .90, .060)], [.006, .009, .007, .001], .006, n=8))
    ps.append(lock([(150, .93, .02), (140, .90, .05), (128, .82, .066)], [.006, .009, .001], .006, n=6))
    ps.append(lock([(-140, .60, .02), (-132, .50, .045), (-124, .40, .052)], [.006, .010, .001], .006, n=6))
    # coronet braid
    cor = []
    for a in np.linspace(-118, 118, 15):
        cor.append(hp(a, .80 + .115 * math.cos(math.radians(a)) + (.03 if abs(a) < 30 else 0), .026))
    ps.append(plait(cor, .0125, .0098, 5.5, n=34, W=HD, ref=(0, 0, 1), taper=[.55, .9, 1, 1, 1, .9, .55], m=4))
    # long back braid (spring bones in-engine)
    def bw(t):
        t = t * 3
        if t < .35:
            return mixw({"Head": 1.0}, {"Braid1": 1.0}, t / .35)
        if t < 1.2:
            return mixw({"Braid1": 1.0}, {"Braid2": 1.0}, float(smooth((t - .75) / .45)))
        return mixw({"Braid2": 1.0}, {"Braid3": 1.0}, float(smooth((t - 1.7) / .5)))
    ps.append(plait([(0, .086, 1.468), (0, .110, 1.40), (0, .120, 1.30), (0, .124, 1.18), (0, .122, 1.07), (0, .118, 1.0)], .025, .0205, 3.6, n=30, W=bw,
                    ref=(0, 1, 0), taper=[.75, 1.05, 1.12, 1.0, .84, .60], m=5))
    B3 = {"Braid3": 1.0}
    ps.append(clump([(0, .118, 1.005), (.002, .120, .95), (-.004, .114, .885)], [.013, .021, .001], .016, (0, 1, 0), n=7, W=B3, tip=P.HAIR_DARK))
    # bronze bell tie
    ps.append(revolve([(.0165, .985), (.0200, .990), (.0200, 1.012), (.0165, 1.017)], 12, color=P.BRONZE, layer=P.L_METAL, W=B3).move(0, .118, 0))
    bell = revolve([(.0002, .0), (.013, .0), (.0165, .001), (.0120, .012), (.0095, .024), (.004, .030), (.0002, .031)], 10, color=P.BRONZE, layer=P.L_METAL, W=B3)
    ps.append(bell.move(.021, .124, .966))
    # tuning-fork pin
    for dx in (-.006, .006):
        ps.append(tube([(dx, 0, .0), (dx, 0, .05)], .0022, m=5, color=P.BRONZE, layer=P.L_METAL, W=HD).rotate((0, 1, 0), 62).rotate((0, 0, 1), -8).move(head.at(102, .66, .034)))
    ps.append(tube([(0, 0, -.04), (0, 0, .002)], .0024, m=5, color=P.BRONZE, layer=P.L_METAL, W=HD).rotate((0, 1, 0), 62).rotate((0, 0, 1), -8).move(head.at(102, .66, .034)))
    return ps


def hand(sk, S, skin, glove=None, W=None, k=1.0, fingers=True, claw=0):
    """Hand in a relaxed grip, fingers curled round the socket axis."""
    f = getattr(sk, S.lower() + "_hand")
    h, g, n = f["h"], f["g"], f["n"]
    wr = sk.head[S + "Hand"]
    HW, FW = {S + "Hand": 1.0}, {S + "Fingers": 1.0}
    c = glove or skin
    lay = P.L_LEATHER if glove else P.L_PLAIN
    L = lambda a, b, d: wr + (h * a + g * b + n * d) * k
    ps = [limb([(L(-.012, 0, 0), .021 * k, .017 * k, HW), (L(.020, 0, -.001), .031 * k, .0165 * k, HW), (L(.055, 0, -.002), .039 * k, .0165 * k, HW), (L(.088, 0, .000), .037 * k, .0145 * k, HW)],
               n=6, m=12, ref=tuple(np.cross(h, g) * 1.0), color=c, layer=lay, rnd1=True)]
    for i, off in enumerate((.0285, .0095, -.0095, -.0275)):
        ln = (.92, 1.0, .96, .80)[i]
        pts = [L(.080, off, .000), L(.080 + .030 * ln, off, .004), L(.080 + .040 * ln, off * .97, .024 * ln + .006), L(.080 + .022 * ln, off * .95, .043 * ln + .004), L(.080 + .000 * ln, off * .95, .043 * ln)]
        r = (.0098, .0092, .0088, .0080, .0070)
        tipc = skin
        q = limb([(p, rr * k * (1 if ln > .85 else .88), rr * k * (1 if ln > .85 else .88), HW if j == 0 else FW) for j, (p, rr) in enumerate(zip(pts, r))], n=6, m=6, ref=tuple(g), color=c, layer=lay, rnd1=True)
        if glove and claw == 0 and glove == P.LEATHER_DARK:   # fingerless glove
            mm = 7
            for v in range(len(q.V)):
                if v // mm >= 2:
                    q.C[v, :3], q.L[v] = tipc, P.L_PLAIN
        ps.append(q)
    ps.append(limb([(L(.022, .024, .004), .0135 * k, .0125 * k, HW), (L(.048, .043, .013), .0115 * k, .0110 * k, HW), (L(.072, .041, .029), .0098 * k, .0095 * k, HW), (L(.090, .028, .038), .0078 * k, .0078 * k, HW)],
                   n=7, m=8, ref=tuple(n), color=c, layer=lay, rnd1=True))
    return ps


def leg_w(v, side, hem=0.0):
    """Skirt weights: hips near the belt, following the legs toward the hem."""
    t = float(np.clip((.92 - v[2]) / .30, 0, 1))
    k = .84 * float(smooth(t * 1.15))
    s = float(np.clip(v[0] / .075, -1, 1)) * .5 + .5
    s = float(smooth(s))
    return {"Hips": 1 - k, "LeftUpperLeg": k * s, "RightUpperLeg": k * (1 - s)}


def build(tex_dir):
    paint_face(f"{tex_dir}/maren_face.png", HEAD_H, FACE)
    ps = []
    ps.append(head.mesh(P.SKIN, HD, (0, 0, 1)))
    ps += [ear(head, 1, P.SKIN, HD), ear(head, -1, P.SKIN, HD)]
    ps += hair()
    UC, CH, SP, HI = {"UpperChest": 1.0}, {"Chest": 1.0}, {"Spine": 1.0}, {"Hips": 1.0}
    ps.append(limb([((0, .016, 1.30), .050, .048, UC), ((0, .012, 1.365), .040, .039, {"Neck": 1.0}), ((0, .004, 1.43), .038, .038, {"Neck": .5, "Head": .5}), ((0, -.002, 1.475), .036, .036, HD)], n=7, m=14, color=P.SKIN_SHADE))
    # --- coat torso ---
    sh = {"UpperChest": .55, "LeftShoulder": .225, "RightShoulder": .225}
    rows = [(.930, 0, .004, .118, .092, .098, 2.3, HI), (.985, 0, .004, .104, .083, .086, 2.3, SP), (1.045, 0, .006, .102, .083, .083, 2.3, {"Spine": .6, "Chest": .4}),
            (1.12, 0, .006, .115, .094, .088, 2.3, CH), (1.19, 0, .006, .127, .108, .092, 2.35, {"Chest": .4, "UpperChest": .6}), (1.255, 0, .010, .133, .099, .092, 2.4, UC),
            (1.310, 0, .014, .122, .074, .078, 2.3, UC), (1.348, 0, .014, .074, .055, .060, 2.1, UC), (1.368, 0, .013, .050, .046, .050, 2.0, UC)]
    body = torso(rows, n=15, m=20, color=P.TEAL, layer=P.L_CLOTH, uvs=(6, 6))
    ps.append(body)
    # --- flared coat skirt: bell curve, open at the front, bronze hem ---
    def skirt(z0, z1, r0, flare, a0, a1, col, off=0.0, n=8, m=26, lay=P.L_CLOTH, trim=None, dip=0.0):
        th = np.radians(np.linspace(a0, a1, m))
        R = []
        for i in range(n):
            t = i / (n - 1)
            fl = flare * (t ** 1.35) + .016 * math.sin(t * math.pi)
            row = []
            for a in th:
                x, y = math.sin(a), -math.cos(a)
                pleat = 1 + .035 * t * math.sin(a * 9)
                rx, ry = (r0[0] + fl + off) * pleat, (r0[1] + fl * .9 + off) * pleat
                back = .5 - .5 * math.cos(a)
                row.append((rx * x, .004 + ry * y, z0 + (z1 - dip * back - z0) * t))
            R.append(row)
        p = loft(np.array(R), closed=False, color=col, layer=lay, uvs=(6, 6))
        p.weight(lambda v: leg_w(v, 0))
        if trim is not None:
            cut = n - 2
            for i in range(len(p.V)):
                if i // m >= cut:
                    p.C[i, :3] = trim
        fix_out(p, (0, 0, .85))
        inner = p.copy().flip()
        inner.V = inner.V * arr(.965, .965, 1)
        inner.C[:, :3] = P.shade(P.TEAL_DARK, .75) if lay == P.L_CLOTH else P.LEATHER_DARK
        return [p, inner]
    ps += skirt(.952, .655, (.127, .106), .125, 24, 336, P.TEAL, m=28, trim=P.BRONZE, dip=.09)
    # apron: bib + front panel over the coat gap
    ap = skirt(.960, .585, (.127, .106), .142, -34, 34, P.LEATHER, off=.010, m=11, lay=P.L_LEATHER, trim=P.LEATHER_DARK)
    ps += ap
    R = []
    num = catmull([r[:7] for r in rows], 40)
    for z in np.linspace(.945, 1.235, 9):
        r = num[np.argmin(np.abs(num[:, 0] - z))]
        hw = np.interp(z, [.945, 1.0, 1.235], [44, 38, 30])
        row = []
        for a in np.radians(np.linspace(-hw, hw, 9)):
            e = 2 / r[6]
            row.append(((r[3] + .008) * math.copysign(abs(math.sin(a)) ** e, a), r[2] - (r[4] + .009) * abs(math.cos(a)) ** e, z))
        R.append(row)
    bib = loft(np.array(R), closed=False, color=P.LEATHER, layer=P.L_LEATHER, uvs=(5, 5))
    bib.weight(lambda v: mixw(SP, CH, float(smooth((v[2] - .97) / .12))) if v[2] < 1.10 else mixw(CH, UC, float(smooth((v[2] - 1.10) / .10))))
    for i in range(len(bib.V)):
        if i // 9 in (0, 8) or i % 9 in (0, 8):
            bib.C[i, :3] = P.LEATHER_DARK
    ps.append(fix_out(bib, (0, .1, 1.1)))
    ps.append(box(.075, .012, .055, .004, P.shade(P.LEATHER, 1.1), P.L_LEATHER, W=mixw(CH, UC, .4)).rotate((1, 0, 0), -5).move(.012, -.112, 1.125))
    # apron straps crossing at the back
    for sx in (1, -1):
        pts = [(.052 * sx, -.092, 1.235), (.068 * sx, -.066, 1.315), (.070 * sx, .012, 1.358), (.052 * sx, .084, 1.300), (.0, .108, 1.19), (-.055 * sx, .098, 1.07), (-.080 * sx, .078, .975)]
        W = [UC, UC, UC, UC, mixw(CH, UC, .6), mixw(SP, CH, .6), HI]
        s = limb([(p, .012, .0045, ww) for p, ww in zip(pts, W)], n=16, m=6, ref=(1, 0, 0) if False else (0, 0, 1), color=P.LEATHER_DARK, layer=P.L_LEATHER)
        ps.append(s)
        ps.append(ellipsoid((.050 * sx, -.108, 1.222), (.010, .006, .010), 5, 8, color=P.BRONZE, layer=P.L_METAL, W=UC))
    # belt, buckle, pouch, three hanging bell-pin loops
    belt = torso([(.935, 0, .004, .126, .101, .106, 2.3, HI), (.950, 0, .004, .1285, .1035, .108, 2.3, HI), (.972, 0, .004, .122, .097, .101, 2.3, HI), (.985, 0, .004, .117, .094, .097, 2.3, HI)], n=5, m=24, color=P.LEATHER_DARK, layer=P.L_LEATHER, uvs=(5, 5))
    ps.append(belt)
    ps.append(box(.050, .014, .042, .005, P.BRONZE, P.L_METAL, W=HI).move(0, -.112, .960))
    ps.append(box(.026, .016, .020, .003, P.LEATHER_DARK, W=HI).move(0, -.113, .960))
    ps.append(box(.052, .072, .080, .012, P.LEATHER, P.L_LEATHER, W=mixw(HI, {"RightUpperLeg": 1.0}, .25)).rotate((0, 0, 1), 0).rotate((0, 1, 0), 8).move(-.146, .012, .905))
    ps.append(box(.058, .078, .030, .010, P.LEATHER_DARK, P.L_LEATHER, W=mixw(HI, {"RightUpperLeg": 1.0}, .25)).rotate((0, 1, 0), 8).move(-.144, .012, .940))
    # --- scarf: two chunky wraps + tail ---
    def wrap(z, rx, ry, rr, tilt, ph, col):
        th = np.linspace(0, 2 * np.pi, 21)[:-1]
        c = np.stack([rx * np.sin(th), .010 - ry * np.cos(th), z + tilt * np.cos(th) + .006 * np.sin(3 * th + ph)], 1)
        R = []
        for i, t in enumerate(th):
            o = norm(arr(math.sin(t), -math.cos(t), 0))
            k = 1 + .16 * math.sin(4 * t + ph)
            q = np.arange(8) / 8 * 2 * np.pi
            R.append([c[i] + o * math.cos(b) * rr * .80 * k + arr(0, 0, 1) * math.sin(b) * rr * k for b in q])
        R.append(R[0])
        p = loft(np.array(R), color=col, layer=P.L_CLOTH, uvs=(7, 7), W={"UpperChest": .8, "Neck": .2})
        return fix_ring(p, c)
    def fix_ring(p, c):
        N = p.normals()
        d = [np.dot(N[i], p.V[i] - c[np.argmin(np.linalg.norm(c - p.V[i], axis=1))]) for i in range(len(p.V))]
        if np.mean(d) < 0:
            p.flip()
        p.N = None
        return p
    ps.append(wrap(1.352, .076, .074, .026, -.014, 0, P.CREAM))
    ps.append(wrap(1.385, .064, .064, .023, -.018, 2, P.shade(P.CREAM, .97)))
    ps.append(ellipsoid((.050, .076, 1.368), (.027, .022, .030), 6, 10, color=P.CREAM, layer=P.L_CLOTH, W=UC))
    def tail(pts, wd, W):
        q = catmull(pts, 11)
        R = []
        for i, p in enumerate(q):
            t = i / 10
            hw = np.interp(t, [0, .3, 1], [.5, .9, 1.15]) * wd
            R.append([p + arr(a * hw, .008 * math.sin(a * 5 + t * 5) + b, 0) for a, b in ((-1, 0), (-.5, .007), (0, .003), (.5, .008), (1, 0), (.5, -.004), (0, -.007), (-.5, -.004))])
        s = loft(np.array(R), color=P.CREAM, layer=P.L_CLOTH, uvs=(7, 7), cap1=True)
        fix_out(s)
        s.weight(lambda v: mixw(UC, {"Scarf1": 1.0}, float(smooth((1.37 - v[2]) / .06))) if v[2] > 1.27 else mixw({"Scarf1": 1.0}, {"Scarf2": 1.0}, float(smooth((1.25 - v[2]) / .08))))
        s.paint(lambda v, c: P.TEAL if W - .055 < v[2] < W - .030 or W - .020 < v[2] < W - .008 else c)
        return s
    ps.append(tail([(.050, .088, 1.37), (.070, .120, 1.29), (.088, .134, 1.17), (.098, .138, 1.04)], .034, 1.115))
    ps.append(tail([(.052, .080, 1.36), (.094, .102, 1.29), (.118, .116, 1.20), (.128, .122, 1.13)], .026, 1.190))
    # --- arms ---
    for S, sx in (("Left", 1), ("Right", -1)):
        H = SK.head
        a, e, r = H[S + "UpperArm"], H[S + "LowerArm"], H[S + "Hand"]
        UA, LA, HN = {S + "UpperArm": 1.0}, {S + "LowerArm": 1.0}, {S + "Hand": 1.0}
        d1, d2 = norm(e - a), norm(r - e)
        ps.append(limb([(arr(.070 * sx, .012, 1.302), .040, .052, {"UpperChest": .7, S + "Shoulder": .3}), (arr(.108 * sx, .012, 1.303), .047, .056, {"UpperChest": .3, S + "Shoulder": .5, S + "UpperArm": .2}), (a + arr(.004 * sx, 0, -.012), .050, .054, {S + "Shoulder": .25, S + "UpperArm": .75}),
                        (a + d1 * .07, .047, .048, UA), (a + d1 * .15, .0425, .043, UA), (e - d1 * .02, .041, .041, {S + "UpperArm": .65, S + "LowerArm": .35}), (e + d2 * .035, .043, .043, {S + "UpperArm": .12, S + "LowerArm": .88})],
                       n=14, m=12, color=P.TEAL, layer=P.L_CLOTH, uvs=(6, 6)))
        # rolled cuff
        ps.append(limb([(e + d2 * .020, .044, .044, {S + "UpperArm": .2, S + "LowerArm": .8}), (e + d2 * .026, .054, .054, LA), (e + d2 * .050, .056, .056, LA), (e + d2 * .064, .052, .052, LA), (e + d2 * .066, .036, .036, LA)], n=9, m=14, color=P.TEAL_DARK, layer=P.L_CLOTH, uvs=(6, 6)))
        ps.append(limb([(e + d2 * .02, .034, .033, LA), (e + d2 * .09, .0345, .033, LA), (e + d2 * .16, .028, .026, LA), (r, .0225, .0195, {S + "LowerArm": .5, S + "Hand": .5})], n=8, m=12, color=P.SKIN))
        if sx > 0:   # founder's gauntlet on the left arm
            ps.append(limb([(e + d2 * .072, .050, .049, LA), (e + d2 * .082, .053, .052, LA), (e + d2 * .15, .041, .039, LA), (r - d2 * .012, .034, .032, {S + "LowerArm": .6, S + "Hand": .4}), (r + d2 * .012, .033, .025, HN)], n=11, m=14, color=P.LEATHER, layer=P.L_LEATHER, uvs=(5, 5), cap0=True))
            for t in (.088, .135):
                ps.append(limb([(e + d2 * t, .0525 - (t - .088) * .18, .0515 - (t - .088) * .18, LA), (e + d2 * (t + .012), .0525 - (t - .088) * .20, .0515 - (t - .088) * .20, LA)], n=2, m=14, color=P.LEATHER_DARK, layer=P.L_LEATHER, cap0=True, cap1=True))
            ps.append(limb([(e + d2 * .066, .0535, .0525, LA), (e + d2 * .076, .0560, .0550, LA), (e + d2 * .084, .0535, .0525, LA)], n=4, m=14, color=P.BRONZE, layer=P.L_METAL))
            ps += hand(SK, S, P.SKIN, P.LEATHER, k=1.09)
        else:
            ps.append(limb([(r - d2 * .035, .0265, .0245, LA), (r - d2 * .010, .0270, .0230, {S + "LowerArm": .5, S + "Hand": .5}), (r + d2 * .014, .0300, .0205, HN)], n=5, m=12, color=P.LEATHER_DARK, layer=P.L_LEATHER, cap0=True))
            ps += hand(SK, S, P.SKIN, P.LEATHER_DARK)
        # --- legs ---
        hipj, kn, an = H[S + "UpperLeg"], H[S + "LowerLeg"], H[S + "Foot"]
        UL, LL, FT, TO = {S + "UpperLeg": 1.0}, {S + "LowerLeg": 1.0}, {S + "Foot": 1.0}, {S + "Toes": 1.0}
        ps.append(limb([((.050 * sx, .006, .925), .060, .076, HI), ((.074 * sx, .006, .862), .068, .080, {"Hips": .45, S + "UpperLeg": .55}), ((.083 * sx, .002, .74), .070, .075, UL), ((.088 * sx, -.004, .60), .057, .060, UL),
                        ((.090 * sx, -.007, .50), .047, .050, {S + "UpperLeg": .6, S + "LowerLeg": .4}), ((.0915 * sx, .001, .42), .047, .049, LL), ((.093 * sx, .008, .36), .049, .050, LL)], n=15, m=14, color=P.CHARCOAL, layer=P.L_CLOTH, uvs=(6, 6), cap0=True))
        # tall boot with folded top
        ps.append(limb([((.0925 * sx, .006, .385), .054, .056, LL), ((.093 * sx, .012, .30), .053, .057, LL), ((.0945 * sx, .015, .20), .043, .047, LL), ((.096 * sx, .014, .12), .038, .042, {S + "LowerLeg": .6, S + "Foot": .4}), ((.097 * sx, .010, .065), .040, .048, FT), ((.097 * sx, .008, .012), .041, .050, FT)],
                       n=14, m=14, color=P.LEATHER, layer=P.L_LEATHER, uvs=(5, 5)))
        ps.append(limb([((.0925 * sx, .006, .402), .052, .053, LL), ((.0925 * sx, .006, .398), .061, .063, LL), ((.093 * sx, .009, .35), .062, .065, LL), ((.093 * sx, .010, .335), .056, .059, LL)], n=7, m=14, color=P.LEATHER_DARK, layer=P.L_LEATHER, uvs=(5, 5)))
        for z in (.265, .165):
            k = .0545 if z > .2 else .046
            ps.append(limb([((.0935 * sx, .013, z + .010), k, k + .004, LL), ((.0935 * sx, .013, z - .010), k - .001, k + .003, LL)], n=2, m=14, color=P.LEATHER_DARK, layer=P.L_LEATHER, cap0=True, cap1=True))
            ps.append(box(.022, .010, .024, .003, P.BRONZE, P.L_METAL, W=LL).move((.0935 + k - .044 + .012) * sx if False else .0935 * sx + .010 * sx, .013 - k - .004, z))
        t = H[S + "Toes"]
        foot = limb([((.097 * sx, .056, .040), .030, .034, FT), ((.097 * sx, .030, .046), .041, .044, FT), ((.099 * sx, -.030, .047), .043, .044, FT), ((.102 * sx, -.090, .034), .047, .032, {S + "Foot": .5, S + "Toes": .5}), ((.104 * sx, -.135, .029), .043, .027, TO), ((.104 * sx, -.166, .024), .028, .020, TO)],
                    n=12, m=12, ref=(0, 0, 1), color=P.LEATHER, layer=P.L_LEATHER, uvs=(5, 5), rnd0=True, rnd1=True)
        foot.V[:, 2] = np.maximum(foot.V[:, 2], .012)
        for i, v in enumerate(foot.V):
            if v[1] < -.128:
                foot.C[i, :3], foot.L[i] = P.BRONZE, P.L_METAL
        ps.append(foot)
        sole = torso([(.0, .100 * sx, 0, .046, .160, .092, 2.4, FT), (.016, .100 * sx, 0, .046, .160, .094, 2.6, FT)], n=2, m=18, color=P.shade(P.LEATHER_DARK, .7), cap0=True, cap1=True)
        sole.warp(lambda v: (v[0] - (v[0] - .100 * sx) * (.22 if v[1] > .02 else 0), v[1], v[2]))
        sole.weight(lambda v: mixw(FT, TO, float(smooth((-.075 - v[1]) / .06))))
        ps.append(sole)
    # knee pad on her left leg only
    ps.append(ellipsoid((.090, -.036, .497), (.046, .036, .056), 7, 12, color=P.LEATHER, layer=P.L_LEATHER, W=mixw({"LeftUpperLeg": 1.0}, {"LeftLowerLeg": 1.0}, .5)))
    ps.append(ellipsoid((.090, -.070, .497), (.012, .010, .012), 5, 8, color=P.BRONZE, layer=P.L_METAL, W=mixw({"LeftUpperLeg": 1.0}, {"LeftLowerLeg": 1.0}, .5)))
    return bake_ao(merge(ps), rays=18, dist=.22, strength=.9)
