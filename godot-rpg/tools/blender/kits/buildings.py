"""Tarnhollow kit: round limewashed houses under bell-curved verdigris roofs. Fronts face -Y (door side)."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *

PI = math.pi


def stadium(r, L, n=28, z=0.0, a_off=0.0):
    """Ring of radius r stretched by L along X. L=0 gives a circle."""
    th = np.arange(n) / n * 2 * PI + PI / n
    pts = np.stack([r * np.cos(th), r * np.sin(th), np.full(n, z)], 1)
    pts[:, 0] += np.sign(np.cos(th)) * L / 2
    return pts


def sweep(profile, L=0.0, n=28, **k):
    """profile [(r, z)] swept round the footprint."""
    return loft(np.array([stadium(r, L, n, z) for r, z in profile]), **k)


def beam(a, b, w, d=None, color=P.TIMBER, bevel=.02, ref=(0, 1, 0), layer=P.L_TIMBER):
    """Squared timber from a to b with grain along its length."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    v = b - a
    ln = np.linalg.norm(v)
    p = box(w, d or w, ln, bevel, color, layer, uvs=.7)
    t = v / ln
    s = np.cross(ref, t)
    s = norm(s) if np.linalg.norm(s) > 1e-3 else arr(1, 0, 0)
    R = np.stack([s, np.cross(t, s), t], 1)
    p.V, p.N = p.V @ R.T, p.N @ R.T
    return p.move((a + b) / 2)


def finial(h=1.0, z=0.0, bell=True):
    k = h
    ps = [revolve([(.0005, 0), (.16*k, 0), (.20*k, .05*k), (.12*k, .14*k), (.06*k, .20*k), (.05*k, .34*k), (.12*k, .42*k), (.14*k, .50*k), (.10*k, .60*k), (.045*k, .68*k), (.035*k, .95*k), (.0005, 1.25*k)],
                  8, color=P.BRONZE, layer=P.L_METAL, uvs=(2, 2))]
    return [p.move(0, 0, z) for p in ps]


def bell_roof(r, L, z0, h, over=.55, n=28, col=P.VERDIGRIS, ribs=10, fin=.8, lip=True):
    """Flared lip, long concave skirt, full shoulder, round crown: a bell seen from outside."""
    R = r + over
    prof = [(R, 0), (R * .925, .055 * h), (R * .845, .15 * h), (R * .765, .28 * h), (R * .69, .43 * h), (R * .61, .58 * h), (R * .50, .73 * h), (R * .355, .86 * h), (R * .19, .95 * h), (max(.05, R * .045), 1.0 * h)]
    p = sweep([(a, z0 + b) for a, b in prof], L, n, color=col, layer=P.L_SHINGLE, uvs=(.42, .42))
    p.paint(lambda v, c: P.mix(P.VERDIGRIS_DARK, c, float(np.clip(.35 + (v[2] - z0) / h * .9, 0, 1))))
    ps = [p]
    # bronze sound-bow band at the lip, dark soffit beneath
    ps.append(sweep([(R - .02, z0 - .10), (R + .06, z0 - .11), (R + .09, z0 - .03), (R + .03, z0 + .05), (R - .03, z0 + .07)], L, n, color=P.COPPER_RAW, layer=P.L_METAL, uvs=(1, 1)))
    ps.append(sweep([(r - .05, z0 + .22), (R - .02, z0 - .10)], L, n, color=P.TIMBER_DARK, layer=P.L_TIMBER, uvs=(.6, .6)).flip())
    # inscription bands like a cast bell
    for f, k in ((.30, .755), (.60, .600)):
        ps.append(sweep([(R * k + .015, z0 + f * h - .05), (R * k + .055, z0 + f * h - .03), (R * k + .045, z0 + f * h + .05), (R * k - .02, z0 + f * h + .07)], L, n, color=P.BRONZE, layer=P.L_METAL))
    if L > .1:   # ridge for long roofs
        ps.append(beam((-L / 2, 0, z0 + h * .995), (L / 2, 0, z0 + h * .995), .16, .16, P.BRONZE_DARK, .04, layer=P.L_METAL))
        for s in (-1, 1):
            ps += [q.move(s * L / 2, 0, 0) for q in finial(fin * .8, z0 + h * .97)]
    else:
        ps += finial(fin, z0 + h * .97)
    return ps


def arch_pts(w, h, n=9):
    """Door/window outline (x, z), springing at h - w/2, flared like a bell mouth at the foot."""
    r = w / 2
    pts = [(r, 0), (r, (h - r) * .5), (r, h - r)]
    pts += [(r * math.cos(a), h - r + r * math.sin(a)) for a in np.linspace(0, PI, n)[1:-1]]
    pts += [(-x, z) for x, z in reversed(pts[:3])]
    return pts


def frame(outline, w, d, color, layer, closed=False, y0=0.0):
    """Raised moulding following an outline in the XZ plane, projecting toward -Y."""
    o = np.array([(x, 0, z) for x, z in outline], float)
    c = o.mean(0)
    n = len(o)
    nx = np.zeros_like(o)
    for i in range(n):
        a, b = o[i - 1] if (i > 0 or closed) else o[i], o[(i + 1) % n] if (i < n - 1 or closed) else o[i]
        t = norm(b - a)
        m = arr(-t[2], 0, t[0])
        nx[i] = m if np.dot(m, o[i] - c) > 0 else -m
    R = [np.stack([p, p + arr(0, -d, 0) + m * w * .12, p + arr(0, -d, 0) + m * w * .85, p + m * w]) for p, m in zip(o, nx)]
    if closed:
        R.append(R[0])
    p = loft(np.array(R), closed=False, color=color, layer=layer, uvs=(1, 1), smooth=False)
    p.move(0, y0, 0)
    q = p.copy()
    s = sum(np.dot(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]]), arr(0, -1, 0)) for f in q.F)
    return p if s > 0 else p.flip()


def panel(outline, y, color, layer, uvs=.6):
    V = [(x, y, z) for x, z in outline]
    c = (0, y, sum(z for _, z in outline) / len(outline))
    F = [(len(V), i, (i + 1) % len(V)) for i in range(len(V))]
    p = Part(V + [c], F, [(x * uvs, z * uvs) for x, z in outline] + [(0, c[2] * uvs)], color, layer)
    if p.normals()[0][1] > 0:
        p.flip()
    return p


def door(w=1.15, h=2.2, col=P.TIMBER):
    o = arch_pts(w, h)
    ps = [panel(o, -.03, col, P.L_TIMBER, .8), frame(o, .20, .16, P.STONE, P.L_STONE)]
    for z in (.45, h * .62):   # strap hinges and a ring pull
        ps.append(box(w * .72, .03, .07, .008, P.BRONZE_DARK, P.L_METAL).move(-w * .12, -.05, z))
    ps.append(revolve([(.045, -.012), (.065, 0), (.045, .012)], 8, color=P.BRONZE, layer=P.L_METAL).rotate((1, 0, 0), 90).move(w * .30, -.07, h * .45))
    ps.append(box(w + .7, .55, .16, .04, P.STONE, P.L_STONE).move(0, -.22, .02))
    return ps


def round_window(r=.34, lit=1.0, shutters=False):
    o = [(r * math.cos(a), r * math.sin(a)) for a in np.arange(14) / 14 * 2 * PI]
    ps = [panel(o, -.02, P.GLASS_WARM, P.L_GLOW), frame(o, .11, .13, P.COPPER_RAW, P.L_METAL, closed=True)]
    ps.append(box(.035, .04, 2 * r, .0, P.TIMBER_DARK).move(0, -.04, 0))
    ps.append(box(2 * r, .04, .035, .0, P.TIMBER_DARK).move(0, -.04, 0))
    ps.append(box(r * 1.9, .24, .08, .02, P.STONE, P.L_STONE).move(0, -.08, -r - .14))
    if shutters:
        for s in (-1, 1):
            q = panel([(x * .92, z) for x, z in arch_pts(.42, .74)], 0, P.TEAL, P.L_TIMBER, 1.2)
            b = box(.46, .05, .70, .01, P.TEAL, P.L_TIMBER, uvs=1.2)
            ps.append(b.rotate((0, 0, 1), 18 * s).move(s * (r + .33), -.09, -.02))
            ps.append(box(.40, .03, .05, 0, P.BRONZE_DARK, P.L_METAL).rotate((0, 0, 1), 18 * s).move(s * (r + .33), -.13, .18))
    return ps


def place(ps, r, L, ang, z=0.0, lean=0.0):
    """Mount parts built around the origin (facing -Y) on the wall at ang degrees from the front."""
    a = math.radians(ang)
    out = []
    for p in ps:
        q = p.copy() if isinstance(p, Part) else p
        x = math.sin(a) * r
        cx = math.copysign(L / 2, math.sin(a)) if L and abs(math.sin(a)) > .35 else 0
        q.rotate((0, 0, 1), ang).move(x + cx, -math.cos(a) * r, z)
        out.append(q)
    return out


def walls(r, L, h, n=28, batter=.16, timber=True):
    ps = [sweep([(r + batter + .16, -.7), (r + batter + .16, .30), (r + batter + .10, .42), (r + batter - .02, .46)], L, n, color=P.STONE, layer=P.L_STONE, uvs=(.5, .5))]
    w = sweep([(r + batter - .02, .44), (r + batter * .45, h * .40), (r + batter * .12, h * .72), (r, h)], L, n, color=P.LIMEWASH, layer=P.L_LIMEWASH, uvs=(.30, .30))
    w.paint(lambda v, c: P.mix(P.LIMEWASH_SHADE, c, float(smooth((v[2] - .4) / 1.1))))
    ps.append(w)
    if timber:
        ps.append(sweep([(r - .02, h - .30), (r + .10, h - .28), (r + .10, h - .06), (r - .02, h - .04)], L, n, color=P.TIMBER, layer=P.L_TIMBER, uvs=(.6, .6), smooth=False))
    return ps


def brackets(r, L, z, k=10, reach=.42):
    ps = []
    for i in range(k):
        a = (i + .5) * 360 / k
        b = beam((0, -.02, z - .62), (0, -reach, z - .02), .10, .10, P.TIMBER_DARK, .0)
        ps += place([b], r, L, a)
    return ps


def lantern():
    """Wall lantern: a small bell with a lit mouth."""
    ps = [beam((0, 0, .10), (0, -.42, .16), .05, .05, P.TIMBER_DARK, 0)]
    b = revolve([(.15, 0), (.165, .02), (.12, .10), (.095, .20), (.06, .27), (.0005, .29)], 10, color=P.VERDIGRIS, layer=P.L_METAL)
    g = ellipsoid((0, 0, -.01), (.075, .075, .10), 5, 8, color=P.GLASS_WARM, layer=P.L_GLOW)
    return ps + [q.move(0, -.40, -.16) for q in (b, g)]


def chimney(x, y, z0, z1, r=.24):
    ps = [revolve([(r * 1.15, z0), (r, z0 + .3), (r * .9, z1 - .25), (r * 1.15, z1 - .2), (r * 1.2, z1), (r * .7, z1)], 10, color=P.BRICK, layer=P.L_BRICK, uvs=(.9, .9))]
    ps.append(revolve([(r * 1.35, z1 + .18), (r * 1.15, z1 + .26), (r * .75, z1 + .42), (.0005, z1 + .52)], 10, color=P.VERDIGRIS_DARK, layer=P.L_METAL))
    for a in (45, 135, 225, 315):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        ps.append(beam((c * r, s * r, z1 - .05), (c * r, s * r, z1 + .22), .05, .05, P.SOOT, 0))
    return [p.move(x, y, 0) for p in ps]


def finish(ps, rays=16, dist=1.6, ground=0.0):
    return bake_ao(merge(ps), rays=rays, dist=dist, ground=ground, strength=.8, bias=.02)


# ------------------------------------------------------------------ houses
def house_round():
    r, h = 2.3, 2.7
    ps = walls(r, 0, h) + bell_roof(r, 0, h - .05, 3.0) + brackets(r, 0, h, 9)
    ps += place(door(), r + .13, 0, 0) + place(round_window(shutters=True), r + .08, 0, 62, 1.62) + place(round_window(), r + .08, 0, -66, 1.62) + place(round_window(.28), r + .08, 0, 180, 1.7)
    ps += place(lantern(), r + .06, 0, 27, 2.0) + chimney(.95, .85, 3.0, 5.6)
    return finish(ps)


def house_double():
    """Two overlapping lobes of different height: a figure-eight plan."""
    A = walls(2.35, 0, 3.0) + bell_roof(2.35, 0, 2.95, 3.3, fin=.9) + brackets(2.35, 0, 3.0, 9)
    A += place(door(1.2, 2.25), 2.48, 0, -12) + place(round_window(shutters=True), 2.43, 0, -72, 1.75) + place(round_window(.28), 2.43, 0, 190, 1.8)
    B = walls(1.65, 0, 2.15, 22) + bell_roof(1.65, 0, 2.10, 2.1, over=.45, n=22, fin=.55, col=P.mix(P.VERDIGRIS, P.COPPER_RAW, .35)) + place(round_window(.30, shutters=True), 1.73, 0, 18, 1.35) + place(round_window(.26), 1.73, 0, 110, 1.35)
    for p in B:
        p.move(3.0, -.55, 0)
    return finish(A + B + place(lantern(), 2.41, 0, 16, 2.15) + chimney(-1.0, .9, 3.4, 6.1))


def house_long():
    """Chandlers' hall: stadium plan, twin doors, porch."""
    r, L, h = 2.35, 4.6, 2.9
    ps = walls(r, L, h, 32) + bell_roof(r, L, h - .05, 3.0, n=32, fin=.8)
    for x in (-2.0, 2.0):
        ps += [q.move(x, -r - .13, 0) for q in door(1.2, 2.2)]
    for x in (-3.4, 0, 3.4):
        ps += [q.move(x, -r - .07 + (.05 if abs(x) > 3 else 0), 1.7) for q in round_window(.34, shutters=x == 0)]
    for x in (-2.0, 0, 2.0):
        ps += [q.rotate((0, 0, 1), 180).move(x, r + .07, 1.7) for q in round_window(.30)]
    for x in np.linspace(-2.6, 2.6, 6):
        ps.append(beam((x, -r, h - .65), (x, -r - .45, h - .05), .10, .10, P.TIMBER_DARK, 0))
        ps.append(beam((x, r, h - .65), (x, r + .45, h - .05), .10, .10, P.TIMBER_DARK, 0))
    ps += [q.move(-1.0, -r - .06, 2.05) for q in lantern()] + chimney(1.6, 1.0, 3.4, 6.0) + chimney(-2.6, .8, 3.2, 5.6, .20)
    return finish(ps)


def house_tower():
    """Two-storey ringer's house with a jettied upper drum and outside stair."""
    r, h1, h2 = 1.95, 2.5, 5.0
    ps = walls(r, 0, h1, 24)
    ps.append(sweep([(r - .05, h1 - .02), (r + .42, h1 + .16), (r + .42, h1 + .34), (r + .30, h1 + .36)], 0, 24, color=P.TIMBER, layer=P.L_TIMBER, uvs=(.6, .6), smooth=False))
    up = sweep([(r + .32, h1 + .34), (r + .26, h1 + 1.2), (r + .22, h2)], 0, 24, color=P.LIMEWASH, layer=P.L_LIMEWASH, uvs=(.3, .3))
    ps.append(up)
    for a in range(0, 360, 45):   # half-timbering on the upper drum
        ps += place([beam((0, -.03, h1 + .36), (0, .02, h2), .14, .08, P.TIMBER, 0)], r + .30, 0, a + 22)
    ps += brackets(r, 0, h1 + .1, 8, .40) + bell_roof(r + .24, 0, h2 - .05, 3.3, over=.5, n=24, fin=1.0)
    ps += place(door(1.1, 2.1), r + .13, 0, 0) + place(round_window(.28), r + .08, 0, 100, 1.55) + place(round_window(.28), r + .08, 0, -100, 1.55)
    for a in (0, 90, 180, 270):
        ps += place(round_window(.36, shutters=a == 0), r + .27, 0, a, h1 + 1.45)
    ps += place(lantern(), r + .06, 0, 38, 1.9)
    return finish(ps)


def house_small():
    """Net-mender's hut: squat, wide-brimmed roof on posts."""
    r, h = 1.7, 2.0
    ps = walls(r, 0, h, 22) + bell_roof(r, 0, h - .1, 2.1, over=1.05, n=22, fin=.55, col=P.mix(P.VERDIGRIS, P.VERDIGRIS_DARK, .4))
    ps += place(door(1.0, 1.85), r + .13, 0, 0) + place(round_window(.27), r + .08, 0, 75, 1.25) + place(round_window(.27), r + .08, 0, -75, 1.25)
    for a in (42, 90, 138, 222, 270, 318):
        x, y = math.sin(math.radians(a)) * 2.5, -math.cos(math.radians(a)) * 2.5
        ps.append(beam((x, y, -.4), (x, y, h - .12), .13, .13, P.TIMBER, .02))
    return finish(ps)


# ------------------------------------------------------------------ landmarks
def bell_tower():
    """Open timber tower, ~19 m. The great bell hangs low enough to strike (separate mesh)."""
    ps = [revolve([(4.7, -1.2), (4.7, .0), (4.55, .12), (4.2, .14), (4.2, .32), (4.05, .44), (.0005, .46)], 28, color=P.STONE, layer=P.L_COBBLE, uvs=(.4, .4))]
    zb, zt, a0, a1 = .40, 11.2, 2.9, 1.55
    C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    leg = lambda c, z: arr(c[0], c[1], 0) * (a0 + (a1 - a0) * ((z - zb) / (zt - zb)) ** .82) + arr(0, 0, z)
    zs = [zb, 3.9, 6.6, 9.0, zt]
    for c in C:
        ps.append(box(.95, .95, .55, .08, P.STONE_DARK, P.L_STONE).move(c[0] * a0, c[1] * a0, .62))
        for z0, z1 in zip(zs, zs[1:]):
            ps.append(beam(leg(c, z0), leg(c, z1 + .05), .42, .42, P.TIMBER, .05))
    for i, z in enumerate(zs[1:]):
        for k in range(4):
            a, b = leg(C[k], z), leg(C[(k + 1) % 4], z)
            o = norm(b - a) * .32
            ps.append(beam(a - o, b + o, .30, .30, P.TIMBER_DARK, .04))
            if i > 0:   # crossed braces above head height keep the arch open to walk through
                ps.append(beam(leg(C[k], zs[i]), leg(C[(k + 1) % 4], z), .16, .16, P.TIMBER, .0))
                ps.append(beam(leg(C[(k + 1) % 4], zs[i]), leg(C[k], z), .16, .16, P.TIMBER, .0))
            else:
                m = (a + b) / 2
                for q in (C[k], C[(k + 1) % 4]):
                    ps.append(beam(leg(q, 2.7), m + (leg(q, z) - m) * .38, .20, .20, P.TIMBER, 0))
    # headstock carrying the great bell
    ps.append(beam((-3.0, 0, 6.6), (3.0, 0, 6.6), .50, .46, P.TIMBER_DARK, .05))
    for x in (-.55, .55):
        ps.append(beam((x, 0, 4.9), (x, 0, 6.5), .10, .16, P.BRONZE_DARK, .02, layer=P.L_METAL))
    # gallery and carillon
    ps.append(box(4.5, 4.5, .22, .04, P.TIMBER, P.L_TIMBER, uvs=.5).move(0, 0, 11.25))
    for k in range(4):
        a, b = arr(*C[k], 0) * 2.15, arr(*C[(k + 1) % 4], 0) * 2.15
        ps.append(beam(a + arr(0, 0, 12.15), b + arr(0, 0, 12.15), .11, .11, P.TIMBER, 0))
        for t in np.linspace(0, 1, 6)[:-1]:
            q = a + (b - a) * t
            ps.append(beam(q + arr(0, 0, 11.3), q + arr(0, 0, 12.15), .09, .09, P.TIMBER_DARK, 0))
        ps.append(beam(arr(*C[k], 0) * 1.7 + arr(0, 0, 11.3), arr(*C[k], 0) * 1.55 + arr(0, 0, 14.1), .28, .28, P.TIMBER, .04))
        for t in (.28, .5, .72):
            q = (a * .74 + (b - a) * .74 * t) + arr(0, 0, 13.55)
            s = .30 + .10 * (t == .5)
            ps.append(small_bell(s, P.BRONZE).move(q - arr(0, 0, s * 1.1)))
        ps.append(beam(a * .74 + arr(0, 0, 13.75), b * .74 + arr(0, 0, 13.75), .16, .16, P.TIMBER_DARK, 0))
    ps += bell_roof(2.25, 0, 14.0, 4.6, over=.75, n=28, fin=1.5)
    # stair of blocks up to the plinth, front
    for i in range(3):
        ps.append(box(2.6, .5, .20, .03, P.STONE, P.L_STONE).move(0, -4.75 - .42 * i, .22 - .17 * i))
    return finish(ps, 14, 2.6)


def small_bell(s, col=P.BRONZE):
    """Unit bell, mouth at z=0, height ~1.1*s."""
    if s < .35:   # distant or tiny: far fewer rings
        return revolve([(.50*s, 0), (.40*s, .24*s), (.31*s, .70*s), (.10*s, .94*s), (.0005, 1.10*s)], 6, color=col, layer=P.L_METAL)
    return revolve([(.40*s, .02*s), (.50*s, 0), (.50*s, .04*s), (.42*s, .20*s), (.34*s, .45*s), (.31*s, .70*s), (.25*s, .86*s), (.10*s, .94*s), (.08*s, 1.10*s), (.0005, 1.12*s)], 10, color=col, layer=P.L_METAL, uvs=(2, 2))


def great_bell():
    """Pivot at the headstock (origin); the lip hangs 3.4 m below."""
    k = 1.0
    pr = [(1.02, .0), (1.12, .02), (1.13, .12), (1.02, .30), (.88, .62), (.78, 1.05), (.73, 1.50), (.68, 1.78), (.52, 1.98), (.26, 2.08), (.24, 2.30), (.0005, 2.32)]
    ps = [revolve(pr, 28, color=P.BRONZE, layer=P.L_METAL, uvs=(1, 1))]
    inn = revolve([(1.02, .0), (.90, .28), (.76, .62), (.66, 1.1), (.60, 1.7), (.0005, 1.86)], 28, color=P.shade(P.BRONZE_DARK, .7), layer=P.L_METAL)
    ps.append(fix_out(inn, (0, 0, .8)).flip())
    for z, r in ((.42, .985), (.52, .945), (1.45, .752), (1.58, .738)):
        ps.append(revolve([(r - .03, z - .035), (r + .03, z - .02), (r + .03, z + .02), (r - .03, z + .035)], 28, color=P.VERDIGRIS, layer=P.L_METAL))
    # three empty pin seats round the waist; the quest fills them
    for a in (-32, 0, 32):
        ps += place([frame([(.10 * math.cos(t), .10 * math.sin(t)) for t in np.arange(8) / 8 * 2 * PI], .06, .06, P.BRONZE_DARK, P.L_METAL, closed=True), panel([(.10 * math.cos(t), .10 * math.sin(t)) for t in np.arange(8) / 8 * 2 * PI], -.012, P.SOOT, P.L_METAL)], .845, 0, a, .92)
    ps.append(tube([(0, 0, 1.8), (0, 0, .2)], .05, m=6, ref=(0, 1, 0), color=P.SOOT, layer=P.L_METAL))
    ps.append(ellipsoid((0, 0, .06), (.19, .19, .24), 7, 10, color=P.SOOT, layer=P.L_METAL))
    p = bake_ao(merge(ps), rays=14, dist=1.0, strength=.8, bias=.02)
    return p.move(0, 0, -3.9)


def foundry():
    """Domed brick kiln with a glowing bell-mouth, tall flue and a casting shed."""
    R = 3.1
    ps = [revolve([(R + .35, -.8), (R + .35, .45), (R + .1, .55), (R, .60)], 28, color=P.STONE, layer=P.L_STONE, uvs=(.5, .5))]
    dome = revolve([(R, .55), (R * 1.0, 1.3), (R * .955, 2.1), (R * .85, 2.95), (R * .67, 3.65), (R * .44, 4.15), (R * .24, 4.40)], 28, color=P.BRICK, layer=P.L_BRICK, uvs=(.75, .75))
    dome.paint(lambda v, c: P.mix(c, P.BRICK_DARK, float(smooth((v[2] - 2.6) / 1.8)) * .8))
    ps.append(dome)
    for a in range(20, 360, 40):     # buttress ribs
        pr = []
        for t in np.linspace(0, 1, 7):
            z = .5 + 3.3 * t
            rr = np.interp(z, [.55, 1.3, 2.1, 2.95, 3.65, 4.15], [R, R, R * .955, R * .85, R * .67, R * .44])
            pr.append((rr + .02, z))
        rb = limb([((0, -r_ - .06 * (1 - t), z), .17 - .05 * t, .26 - .16 * t, {}) for (r_, z), t in zip(pr, np.linspace(0, 1, 7))], n=8, m=4, ref=(0, 1, 0), color=P.BRICK_DARK, layer=P.L_BRICK, uvs=(.75, .75), smooth=False)
        ps += place([rb], 0, 0, a)
    ps.append(revolve([(R * .97, 2.02), (R * 1.0, 2.05), (R * 1.0, 2.18), (R * .95, 2.22)], 28, color=P.VERDIGRIS_DARK, layer=P.L_METAL))
    ps.append(revolve([(.90, 4.2), (.80, 4.5), (.62, 5.6), (.55, 7.2), (.74, 7.35), (.78, 7.6), (.45, 7.6)], 14, color=P.BRICK, layer=P.L_BRICK, uvs=(.75, .75)))
    ps += bell_roof(.62, 0, 7.95, 1.2, over=.35, n=14, fin=.45)
    for a in (45, 135, 225, 315):
        c, s = math.cos(math.radians(a)) * .58, math.sin(math.radians(a)) * .58
        ps.append(beam((c, s, 7.5), (c, s, 8.0), .09, .09, P.SOOT, 0))
    # mouth
    o = arch_pts(1.7, 1.75)
    m = [panel(o, -.10, P.hx("FF9A3C"), P.L_GLOW), frame(o, .34, .42, P.STONE, P.L_STONE), box(2.5, 1.0, .28, .05, P.STONE, P.L_STONE).move(0, -.45, -.06)]
    for x in (-.45, -.15, .15, .45):
        m.append(beam((x, -.20, .05), (x, -.20, 1.45), .05, .05, P.SOOT, 0, layer=P.L_METAL))
    ps += place([q.move(0, 0, .62) for q in m], R + .02, 0, 0)
    # casting shed: copper lean-to on posts, with moulds and an unfinished bell
    sx = -5.3
    for x in (-1.6, 1.6):
        for y in (-1.7, 1.7):
            ps.append(beam((sx + x, y, -.6), (sx + x, y, 2.75 + (.25 if x > 0 else 0)), .22, .22, P.TIMBER, .03))
    ps += [q.move(sx, 0, 0) for q in bell_roof(2.1, 0, 2.75, 1.9, over=.45, n=20, fin=.5, col=P.mix(P.VERDIGRIS, P.COPPER_RAW, .55))]
    ps.append(small_bell(1.25, P.COPPER_RAW).move(sx, .1, .35))
    ps.append(box(1.6, 1.6, .35, .05, P.STONE_DARK, P.L_STONE).move(sx, .1, .16))
    ps.append(revolve([(.30, 0), (.42, .05), (.46, .45), (.40, .62), (.30, .62)], 12, color=P.SOOT, layer=P.L_METAL).move(sx + 1.2, -1.1, .02))
    ps.append(revolve([(.0005, .50), (.33, .50)], 12, color=P.hx("FF9A3C"), layer=P.L_GLOW).flip().move(sx + 1.2, -1.1, .02))
    return finish(ps, 14, 2.0)


def bridge(span=9.0, w=3.0):
    """Hump-backed stone bridge along X. Deck ends sit at z=0."""
    n = 17
    x = np.linspace(-span / 2, span / 2, n)
    top = 1.05 * np.cos(x / span * PI) ** 1.2
    top = np.nan_to_num(top)
    r = 2.55
    bot = np.where(np.abs(x) < r, np.sqrt(np.maximum(0, r * r - x * x)) * .92 - 1.95, -2.4)
    ps = []
    deck = loft(np.array([[(a, y, t + .02) for y in np.linspace(-w / 2, w / 2, 4)] for a, t in zip(x, top)]), closed=False, color=P.STONE, layer=P.L_COBBLE, uvs=(.5, .5))
    if deck.normals()[0][2] < 0:
        deck.flip()
    ps.append(deck)
    for s in (-1, 1):
        R = np.array([[(a, s * (w / 2 + .18), b), (a, s * (w / 2 + .18), t - .02)] for a, b, t in zip(x, np.minimum(bot, top - .28), top)])
        q = loft(R, closed=False, color=P.STONE, layer=P.L_STONE, uvs=(.5, .5))
        if q.normals()[0][1] * s < 0:
            q.flip()
        ps.append(q)
        # parapet with coping and bell-capped piers
        R = np.array([[(a, s * (w / 2 + .20), t - .05), (a, s * (w / 2 + .20), t + .58), (a, s * (w / 2 + .26), t + .60), (a, s * (w / 2 + .26), t + .74), (a, s * (w / 2 - .14), t + .74), (a, s * (w / 2 - .14), t + .60), (a, s * (w / 2 - .08), t + .58), (a, s * (w / 2 - .08), t - .05)] for a, t in zip(x, top)])
        q = loft(R if s > 0 else R[:, ::-1], closed=False, color=P.shade(P.STONE, 1.06), layer=P.L_STONE, uvs=(.5, .5), smooth=False)
        c = sum(np.dot(np.cross(q.V[f[1]] - q.V[f[0]], q.V[f[2]] - q.V[f[0]]), arr(0, 0, 1)) for f in q.F)
        ps.append(q if c > 0 else q.flip())
        for e in (-1, 1):
            ps.append(box(.62, .62, 1.5, .06, P.STONE_DARK, P.L_STONE).move(e * span / 2, s * (w / 2 + .06), .32))
            ps.append(revolve([(.40, 0), (.42, .06), (.30, .22), (.24, .40), (.10, .52), (.0005, .54)], 10, color=P.VERDIGRIS, layer=P.L_METAL).move(e * span / 2, s * (w / 2 + .06), 1.07))
    ib = np.minimum(bot, top - .28)
    soff = loft(np.array([[(a, y, b) for y in (-w / 2 - .18, w / 2 + .18)] for a, b in zip(x, ib)]), closed=False, color=P.STONE_DARK, layer=P.L_STONE, uvs=(.5, .5))
    ps.append(soff if soff.normals()[n][2] < 0 else soff.flip())
    return finish(ps, 14, 1.4, ground=None)


KIT = dict(house_round=house_round, house_double=house_double, house_long=house_long, house_tower=house_tower, house_small=house_small,
           bell_tower=bell_tower, great_bell=great_bell, foundry=foundry, bridge=bridge)
