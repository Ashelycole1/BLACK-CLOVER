"""Bram Oster, master founder. Broad, grey-bearded, 1.92 m. Quest giver."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *
from lib.rig import Skeleton
from lib.face import Head, paint_face, ear
from characters.maren import hand, plait

HEAD_O = arr(0, -.030, 1.602)
HEAD_H = .272
ROWS = [(0, .030, .078, -.020, 2.2), (.07, .056, .090, .010, 2.3), (.18, .0730, .093, .045, 2.4), (.32, .0810, .092, .078, 2.4), (.45, .0835, .090, .096, 2.4),
        (.60, .0850, .093, .102, 2.3), (.76, .0830, .090, .102, 2.2), (.89, .0670, .072, .084, 2.0), (.97, .0390, .042, .050, 2.0), (1.0, .0005, .001, .001, 2.0)]
SK = Skeleton(dict(
    hips=(.004, 1.00), spine=(.004, 1.10), chest=(.010, 1.24), upperchest=(.014, 1.37), neck=(.014, 1.525), head=(-.010, 1.610), headlen=.26,
    clav=(.030, .010, 1.49), shoulder=(.205, .016, 1.470), elbow=(.352, .026, 1.232), wrist=(.474, .004, 1.015), handlen=.185, palm=.033, sock=.60,
    hip=(.105, .004, .955), knee=(.125, -.006, .520), ankle=(.135, .014, .100), toe=(.145, -.125, .032)),
    extra=[("Beard1", "Head", (0, -.115, 1.60), (0, -.150, 1.49)), ("Beard2", "Beard1", (0, -.150, 1.49), (0, -.165, 1.34))])
HD = {"Head": 1.0}
head = Head(HEAD_O, HEAD_H, ROWS, nose=(.33, .024, .0145, .024), socket=(.034, .47, .007), scale=1.08)
FACE = dict(
    skin=P.SKIN_B, blush=P.hx("C8694E"), freckle=P.hx("A8694E"), line=P.hx("33231F"), line_soft=P.hx("9A5B43"), line_mouth=P.hx("6E352B"), nose_z=.315,
    eye=dict(x=.0365, z=.462, w=.0135, h=.0095, iris=P.hx("7A6A3E"), iris_dark=P.hx("3B2F1D"), iris_light=P.hx("C2A865"), iris_r=.60, lash=.85, white=(.95, .93, .88)),
    brow=dict(pts=[(.012, .535), (.028, .570), (.046, .565), (.064, .530)], w=[4.5, 7.0, 6.0, 1.5], color=P.shade(P.BEARD, .82)),
    mouth=dict(pts=[(-.012, .20), (0, .196), (.012, .20)], w=[.6, 1.2, .6]),
    marks=[([(s * .050, .435), (s * .060, .425), (s * .067, .405)], [.3, 1.0, .2], (P.hx("9A5B43"), 170)) for s in (-1, 1)] +
          [([(s * .054, .478), (s * .064, .486), (s * .071, .500)], [.3, .9, .2], (P.hx("9A5B43"), 170)) for s in (-1, 1)] +
          [([(-.024, .655), (0, .662), (.024, .655)], [.2, 1.1, .2], (P.hx("9A5B43"), 150))])


def hp(az, z, off):
    p = head.at(az, max(z, 0), off)
    p[2] += .020 * float(smooth((z - .62) / .38))
    return p


def hair():
    ps = []

    def line(az):
        a = abs((az + 180) % 360 - 180)
        return float(np.interp(a, [0, 30, 50, 66, 80, 96, 120, 180], [.90, .87, .74, .62, .52, .46, .20, .10]))
    azs = np.linspace(-180, 180, 33)[:-1]
    R = [[hp(a, line(a) + (1 - line(a)) * t, .005 + .012 * math.sin(math.pi * min(1, t * 1.1) * .5)) for a in azs] for t in np.linspace(0, 1, 9)]
    cap = loft(np.array(R), color=P.shade(P.BEARD, .92), layer=P.L_HAIR, W=HD, cap1=True)
    ps.append(cap)

    def lock(path, wd, th=.014, tip=P.shade(P.BEARD, .8), col=P.BEARD, W=HD, n=8):
        pts = [hp(*q) if q[1] >= 0 else head.at(q[0], 0, q[2]) + arr(0, 0, q[1] * HEAD_H) for q in path]
        c = HEAD_O + arr(0, .01, HEAD_H * .5)
        return clump(pts, wd, th, [norm(p - c) for p in pts], n=n, W=W, tip=tip, color=col)
    # swept-back mane
    ps.append(lock([(0, .885, .006), (0, .96, .026), (180, .97, .034), (180, .62, .034), (180, .12, .044)], [.010, .026, .028, .026, .002], n=11))
    for a0, a1, wd in ((22, 160, .026), (-22, -160, .026), (44, 146, .027), (-44, -146, .027), (62, 134, .025), (-62, -134, .025), (78, 124, .022), (-78, -124, .022)):
        z0 = line(a0) + .02
        s = 1 if a0 >= 0 else -1
        ps.append(lock([(a0, z0, .006), (a0 * .7 + a1 * .3 if a0 else 0, min(.995, z0 + .12), .026), (a1 * .75 + a0 * .25 if a0 else 180, .82 - .1 * abs(a0) / 80, .032), (a1, .42, .034), (a1 + 6 * s, .10, .046)],
                       [.010, wd, wd * 1.1, wd, .002], n=10))
    # brows are sculpted, catching the light
    for s in (1, -1):
        ps.append(clump([head.at(7 * s, .545, .004), head.at(20 * s, .578, .009), head.at(36 * s, .574, .009), head.at(50 * s, .53, .010)], [.004, .0085, .008, .001], .008, (0, -1, .2), n=7, W=HD, color=P.shade(P.BEARD, .85), tip=P.BEARD_LIGHT))
    # beard: jaw fringe, main mass, two ringed forks
    def bw(z):
        t = float(smooth((1.60 - z) / .12))
        u = float(smooth((1.48 - z) / .10))
        return mixw(mixw(HD, {"Beard1": 1.0}, t), {"Beard2": 1.0}, u)
    def beard(pts, wd, th, out, n=9, tip=P.BEARD_LIGHT, col=P.BEARD):
        q = clump(pts, wd, th, out, n=n, W=HD, color=col, tip=tip)
        return q.weight(lambda v: bw(v[2]))
    for s in (1, -1):
        for a, z, drop, wd in ((88, .46, .10, .019), (76, .34, .15, .023), (62, .25, .19, .026), (46, .19, .23, .028)):
            p0 = head.at(a * s, z, .000)
            o = norm(arr(math.sin(math.radians(a * s)), -math.cos(math.radians(a * s)), 0))
            ps.append(beard([p0 + arr(0, 0, .025), p0 + o * .016, p0 + o * .020 + arr(-.012 * s, -.015, -drop * .55), p0 + arr(-.035 * s, -.032, -drop)], [.010, wd, wd * .95, .002], .015, o))
        # moustache
        m0 = head.at(3 * s, .275, .004)
        ps.append(beard([m0, m0 + arr(.022 * s, -.012, -.004), m0 + arr(.048 * s, .002, -.026), m0 + arr(.066 * s, .014, -.066)], [.007, .0135, .0120, .001], .012, (0, -1, .3), tip=P.BEARD))
    core = limb([((0, -.080, 1.655), .050, .026, HD), ((0, -.108, 1.610), .060, .034, HD), ((0, -.126, 1.555), .058, .036, HD), ((0, -.140, 1.495), .046, .032, HD), ((0, -.150, 1.445), .030, .024, HD)],
                n=9, m=14, ref=(0, 1, 0), color=P.BEARD, layer=P.L_HAIR, rnd1=True)
    core.weight(lambda v: bw(v[2]))
    ps.append(core)
    for x, ln, wd in ((0, .235, .026), (-.030, .20, .024), (.030, .20, .024)):
        ps.append(beard([(x * .6, -.112, 1.655), (x, -.146, 1.585), (x * 1.1, -.168, 1.52), (x * .9, -.172, 1.655 - ln)], [.010, wd, wd * .9, .002], .016, (x * 3, -1, .1)))
    for s in (1, -1):
        ps.append(plait([(.022 * s, -.148, 1.475), (.028 * s, -.166, 1.42), (.032 * s, -.172, 1.36), (.030 * s, -.168, 1.305)], .0125, .0120, 2.4, n=16, W={"Beard2": 1.0}, ref=(0, 1, 0), taper=[1.2, 1.1, .95, .8], color=P.BEARD_LIGHT, m=5, dark=P.shade(P.BEARD, .7)))
        ps.append(revolve([(.016, -.012), (.021, -.008), (.021, .008), (.016, .012)], 10, color=P.BRONZE, layer=P.L_METAL, W={"Beard2": 1.0}).move(.030 * s, -.168, 1.312))
        ps.append(beard([(.030 * s, -.168, 1.305), (.031 * s, -.170, 1.285), (.028 * s, -.166, 1.25)], [.010, .013, .001], .012, (0, -1, 0), n=5))
    return ps


def build(tex_dir):
    paint_face(f"{tex_dir}/bram_face.png", HEAD_H, FACE)
    ps = [head.mesh(P.SKIN_B, HD, (0, 0, 1)), ear(head, 1, P.SKIN_B, HD, .44), ear(head, -1, P.SKIN_B, HD, .44)]
    ps += hair()
    UC, CH, SP, HI = {"UpperChest": 1.0}, {"Chest": 1.0}, {"Spine": 1.0}, {"Hips": 1.0}
    ps.append(limb([((0, .020, 1.47), .078, .070, UC), ((0, .012, 1.55), .066, .062, {"Neck": 1.0}), ((0, -.008, 1.63), .062, .060, HD)], n=6, m=14, color=P.shade(P.SKIN_B, .86)))
    rows = [(1.000, 0, .004, .172, .145, .130, 2.4, HI), (1.09, 0, .000, .178, .166, .128, 2.4, SP), (1.17, 0, -.002, .186, .176, .130, 2.4, {"Spine": .5, "Chest": .5}),
            (1.27, 0, .004, .200, .168, .138, 2.45, CH), (1.37, 0, .012, .212, .150, .142, 2.5, UC), (1.45, 0, .018, .205, .118, .126, 2.4, UC), (1.510, 0, .020, .140, .088, .096, 2.2, UC), (1.545, 0, .018, .080, .070, .074, 2.0, UC)]
    ps.append(torso(rows, n=16, m=22, color=P.SHIRT_B, layer=P.L_CLOTH, uvs=(5, 5)))
    # open waistcoat hugging the back and sides
    num = catmull([r[:7] for r in rows], 40)
    def panel(a0, a1, z0, z1, off, col, lay, m, n, wfn, edge=None):
        R = []
        for z in np.linspace(z0, z1, n):
            r = num[np.argmin(np.abs(num[:, 0] - z))]
            e = 2 / r[6]
            row = []
            for a in np.radians(np.linspace(a0(z) if callable(a0) else a0, a1(z) if callable(a1) else a1, m)):
                s, c = math.sin(a), math.cos(a)
                row.append((r[1] + (r[3] + off) * math.copysign(abs(s) ** e, s), r[2] - ((r[4] if c > 0 else r[5]) + off) * math.copysign(abs(c) ** e, c), z))
            R.append(row)
        q = loft(np.array(R), closed=False, color=col, layer=lay, uvs=(5, 5))
        q.weight(wfn)
        if edge:
            for i in range(len(q.V)):
                if i // m in (0, n - 1) or i % m in (0, m - 1):
                    q.C[i, :3] = edge
        return fix_out(q, (0, .0, (z0 + z1) / 2))
    def tw(v):
        z = v[2]
        return mixw(HI, SP, float(smooth((z - 1.0) / .07))) if z < 1.09 else mixw(SP, CH, float(smooth((z - 1.10) / .13))) if z < 1.25 else mixw(CH, UC, float(smooth((z - 1.27) / .1)))
    ps.append(panel(lambda z: 58 - 18 * (z - 1.0), lambda z: 302 + 18 * (z - 1.0), .985, 1.475, .011, P.VEST_B, P.L_CLOTH, 24, 10, tw, P.BRONZE_DARK))
    ap_a = lambda z: float(np.interp(z, [1.0, 1.1, 1.38], [52, 46, 30]))
    ps.append(panel(lambda z: -ap_a(z), ap_a, .995, 1.385, .018, P.LEATHER, P.L_LEATHER, 11, 9, tw, P.LEATHER_DARK))
    # apron skirt, long
    R = []
    for t in np.linspace(0, 1, 7):
        row = []
        for a in np.radians(np.linspace(-62, 62, 13)):
            row.append(((.188 + .055 * t ** 1.2) * math.sin(a), .004 - (.166 + .050 * t ** 1.2) * math.cos(a) * (1 + .03 * t * math.sin(a * 7)), 1.03 - .47 * t))
        R.append(row)
    sk = loft(np.array(R), closed=False, color=P.LEATHER, layer=P.L_LEATHER, uvs=(5, 5))
    def aw(v):
        k = .85 * float(smooth(np.clip((1.0 - v[2]) / .33, 0, 1)))
        s = float(smooth(np.clip(v[0] / .12, -1, 1) * .5 + .5))
        return {"Hips": 1 - k, "LeftUpperLeg": k * s, "RightUpperLeg": k * (1 - s)}
    sk.weight(aw)
    for i in range(len(sk.V)):
        if i // 13 == 6 or i % 13 in (0, 12):
            sk.C[i, :3] = P.LEATHER_DARK
    fix_out(sk, (0, .1, .8))
    inn = sk.copy().flip()
    inn.V = inn.V * arr(.97, .97, 1)
    inn.C[:, :3] = P.LEATHER_DARK
    ps += [sk, inn]
    # soot smears and a stitched patch give the apron a working life
    sk.paint(lambda v, c: P.mix(c, P.SOOT, .35 * max(0, math.sin(v[0] * 40 + v[2] * 23)) ** 3))
    ps.append(torso([(1.000, 0, .002, .186, .172, .146, 2.4, HI), (1.015, 0, .002, .192, .178, .150, 2.4, HI), (1.055, 0, .000, .194, .182, .150, 2.4, mixw(HI, SP, .4)), (1.070, 0, .0, .188, .176, .146, 2.4, mixw(HI, SP, .5))], n=5, m=24, color=P.LEATHER_DARK, layer=P.L_LEATHER, uvs=(5, 5)))
    ps.append(revolve([(.016, 0), (.040, .0), (.044, .006), (.040, .014), (.016, .014)], 14, color=P.BRONZE, layer=P.L_METAL, W=mixw(HI, SP, .3)).rotate((1, 0, 0), 90).move(0, -.178, 1.036))
    for s in (1, -1):
        pts = [(.080 * s, -.150, 1.385), (.098 * s, -.112, 1.465), (.098 * s, .010, 1.520), (.080 * s, .125, 1.45), (.0, .166, 1.32), (-.09 * s, .152, 1.16), (-.12 * s, .130, 1.06)]
        W = [UC, UC, UC, UC, mixw(CH, UC, .5), CH, SP]
        ps.append(limb([(p, .017, .006, w) for p, w in zip(pts, W)], n=13, m=6, ref=(0, 0, 1), color=P.LEATHER_DARK, layer=P.L_LEATHER))
        ps.append(ellipsoid((.080 * s, -.160, 1.372), (.014, .008, .014), 5, 8, color=P.BRONZE, layer=P.L_METAL, W=UC))
    # tongs hung at his right hip
    TG = mixw(HI, {"RightUpperLeg": 1.0}, .35)
    for dx in (-.010, .010):
        ps.append(tube([(-.205 + dx, .02, 1.02), (-.215 + dx * 2.2, .02, .90), (-.218 - dx, .02, .80), (-.222 + dx * 2, .02, .70)], .0065, m=5, n=7, color=P.SOOT, layer=P.L_METAL, W=TG, ref=(0, 1, 0)))
    for S, sx in (("Left", 1), ("Right", -1)):
        H = SK.head
        a, e, r = H[S + "UpperArm"], H[S + "LowerArm"], H[S + "Hand"]
        UA, LA, HN = {S + "UpperArm": 1.0}, {S + "LowerArm": 1.0}, {S + "Hand": 1.0}
        d1, d2 = norm(e - a), norm(r - e)
        ps.append(limb([(arr(.110 * sx, .018, 1.445), .070, .084, {"UpperChest": .7, S + "Shoulder": .3}), (arr(.160 * sx, .018, 1.455), .080, .092, {"UpperChest": .3, S + "Shoulder": .5, S + "UpperArm": .2}), (a + arr(.008 * sx, 0, -.018), .082, .088, {S + "Shoulder": .25, S + "UpperArm": .75}),
                        (a + d1 * .11, .074, .078, UA), (e - d1 * .05, .062, .064, {S + "UpperArm": .85, S + "LowerArm": .15}), (e - d1 * .005, .062, .063, {S + "UpperArm": .5, S + "LowerArm": .5})], n=12, m=13, color=P.SHIRT_B, layer=P.L_CLOTH, uvs=(5, 5)))
        ps.append(limb([(e - d1 * .035, .064, .066, {S + "UpperArm": .7, S + "LowerArm": .3}), (e - d1 * .030, .073, .075, {S + "UpperArm": .7, S + "LowerArm": .3}), (e + d2 * .004, .074, .075, {S + "UpperArm": .4, S + "LowerArm": .6}), (e + d2 * .010, .055, .055, {S + "UpperArm": .3, S + "LowerArm": .7})], n=8, m=13, color=P.shade(P.SHIRT_B, .9), layer=P.L_CLOTH, uvs=(5, 5)))
        ps.append(limb([(e - d1 * .01, .050, .050, {S + "UpperArm": .4, S + "LowerArm": .6}), (e + d2 * .06, .060, .058, LA), (e + d2 * .13, .053, .050, LA), (e + d2 * .20, .040, .036, LA), (r, .035, .030, {S + "LowerArm": .5, S + "Hand": .5})], n=10, m=12, color=P.SKIN_B))
        ps.append(limb([(r - d2 * .055, .040, .036, LA), (r - d2 * .050, .045, .041, LA), (r - d2 * .015, .044, .039, LA), (r - d2 * .010, .036, .032, LA)], n=6, m=12, color=P.LEATHER_DARK, layer=P.L_LEATHER))
        ps += hand(SK, S, P.SKIN_B, k=1.26)
        UL, LL, FT, TO = {S + "UpperLeg": 1.0}, {S + "LowerLeg": 1.0}, {S + "Foot": 1.0}, {S + "Toes": 1.0}
        ps.append(limb([((.075 * sx, .004, 1.02), .096, .118, HI), ((.104 * sx, .006, .93), .100, .116, {"Hips": .45, S + "UpperLeg": .55}), ((.115 * sx, .000, .78), .092, .100, UL), ((.122 * sx, -.004, .62), .078, .083, UL),
                        ((.125 * sx, -.006, .52), .068, .072, {S + "UpperLeg": .55, S + "LowerLeg": .45}), ((.128 * sx, .004, .40), .070, .074, LL), ((.130 * sx, .008, .34), .076, .078, LL), ((.130 * sx, .008, .315), .062, .066, LL)], n=14, m=13, color=P.TROUSER_B, layer=P.L_CLOTH, uvs=(5, 5), cap0=True))
        ps.append(limb([((.130 * sx, .008, .36), .064, .068, LL), ((.132 * sx, .014, .24), .064, .070, LL), ((.134 * sx, .016, .14), .054, .060, {S + "LowerLeg": .6, S + "Foot": .4}), ((.137 * sx, .012, .07), .056, .064, FT), ((.137 * sx, .010, .014), .058, .066, FT)], n=10, m=13, color=P.LEATHER_DARK, layer=P.L_LEATHER, uvs=(5, 5)))
        ft = limb([((.137 * sx, .072, .046), .042, .042, FT), ((.137 * sx, .035, .054), .057, .052, FT), ((.140 * sx, -.040, .056), .060, .052, FT), ((.145 * sx, -.110, .044), .065, .042, {S + "Foot": .5, S + "Toes": .5}), ((.148 * sx, -.165, .038), .060, .036, TO), ((.148 * sx, -.200, .032), .042, .028, TO)], n=10, m=12, ref=(0, 0, 1), color=P.LEATHER_DARK, layer=P.L_LEATHER, uvs=(5, 5), rnd0=True, rnd1=True)
        ft.V[:, 2] = np.maximum(ft.V[:, 2], .004)
        ps.append(ft)
    return bake_ao(merge(ps), rays=16, dist=.25, strength=.9)
