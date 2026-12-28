"""Props and foliage for Tarnhollow. Foliage stores wind weight in vertex alpha."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *
from kits.buildings import beam, small_bell, finish, revolve as _r, arch_pts

PI = math.pi
L_STRAND = 12   # foliage shader: willow strand texture


def lamp_post():
    ps = [revolve([(.26, -.3), (.26, .16), (.16, .26), (.10, .30)], 10, color=P.STONE, layer=P.L_STONE)]
    ps.append(tube([(0, 0, .2), (0, 0, 1.6), (0, 0, 2.7), (.10, 0, 3.05), (.42, 0, 3.20), (.62, 0, 3.08)], [.075, .06, .055, .05, .045, .03], m=7, n=11, ref=(0, 1, 0), color=P.VERDIGRIS_DARK, layer=P.L_METAL))
    ps.append(revolve([(.26, 0), (.29, .03), (.21, .16), (.16, .34), (.10, .46), (.03, .52), (.0005, .58)], 12, color=P.VERDIGRIS, layer=P.L_METAL).move(.62, 0, 2.55))
    ps.append(ellipsoid((.62, 0, 2.56), (.13, .13, .16), 6, 9, color=P.GLASS_WARM, layer=P.L_GLOW))
    return finish(ps, 12, .8)


def chime_pole():
    ps = [beam((0, 0, -.4), (0, 0, 3.6), .15, .15, P.TIMBER, .02), revolve([(.0005, .26), (.14, .18), (.17, .02), (.20, 0), (.0005, -.01)][::-1], 8, color=P.VERDIGRIS, layer=P.L_METAL).move(0, 0, 3.6)]
    ps.append(beam((-.32, 0, 3.35), (.32, 0, 3.35), .09, .09, P.TIMBER_DARK, 0))
    return finish(ps, 10, .6)


def chime_line(span=8.0, k=9):
    """Hangs along X from pole to pole, attachment height z=0."""
    f = lambda x: -.85 * (1 - (2 * x / span) ** 2)
    xs = np.linspace(-span / 2, span / 2, 13)
    ps = [tube([(x, 0, f(x)) for x in xs], .014, m=4, ref=(0, 1, 0), color=P.ROPE)]
    r = np.random.default_rng(4)
    for i in range(k):
        x = (i + 1) / (k + 1) * span - span / 2
        s = r.uniform(.17, .27)
        d = r.uniform(.10, .30)
        ps.append(tube([(x, 0, f(x)), (x, 0, f(x) - d)], .007, m=3, ref=(0, 1, 0), color=P.ROPE))
        ps.append(small_bell(s, (P.BRONZE, P.VERDIGRIS, P.COPPER_RAW)[i % 3]).move(x, 0, f(x) - d - s * 1.1))
        # a cloth tongue catches the wind
        c = (P.TEAL, P.CREAM, P.COPPER_RAW)[(i + 1) % 3]
        t = Part([(x - .045, 0, f(x) - d - s * .9), (x + .045, 0, f(x) - d - s * .9), (x + .05, 0, f(x) - d - s - .34), (x, 0, f(x) - d - s - .27), (x - .05, 0, f(x) - d - s - .34)], [(0, 1, 2, 3, 4)], None, c, P.L_CLOTH)
        ps += [t, t.copy().flip()]
    p = merge(ps)
    return p.wind(lambda v: float(np.clip(-(v[2] - f(np.clip(v[0], -span / 2, span / 2))) * 1.1, 0, .8)))


def barrel():
    ps = [revolve([(.0005, 0), (.27, 0), (.32, .22), (.335, .42), (.32, .62), (.27, .84), (.0005, .84)], 12, color=P.TIMBER, layer=P.L_TIMBER, uvs=(1.2, 1.2))]
    for z, r in ((.12, .305), (.70, .306)):
        ps.append(revolve([(r - .01, z - .035), (r + .015, z - .03), (r + .015, z + .03), (r - .01, z + .035)], 12, color=P.BRONZE_DARK, layer=P.L_METAL))
    return finish(ps, 10, .6)


def crate():
    ps = [box(.78, .78, .70, .02, P.TIMBER, P.L_TIMBER, uvs=1.1, center=False)]
    for z in (.06, .64):
        for a in (0, 90):
            for s in (-1, 1):
                ps.append(box(.84, .05, .10, 0, P.TIMBER_DARK, P.L_TIMBER).move(0, s * .40, z).rotate((0, 0, 1), a))
    return finish(ps, 10, .6)


def mould_stack():
    """Clay bell moulds cooling in the yard."""
    ps = []
    for x, y, s, c in ((0, 0, 1.0, P.BRICK), (.98, .22, .8, P.shade(P.BRICK, .9)), (.40, .86, .72, P.BRICK_DARK)):
        ps.append(small_bell(s, c).move(x, y, .06))
        ps.append(box(s * 1.15, s * 1.15, .10, .02, P.TIMBER_DARK, P.L_TIMBER).move(x, y, .02))
    return finish(ps, 10, .8)


def jetty(L=10.0, w=2.2):
    ps = []
    n = int(L / .42)
    r = np.random.default_rng(2)
    for i in range(n):
        ps.append(box(w + r.uniform(-.08, .08), .37, .08, 0, P.shade(P.TIMBER, r.uniform(.88, 1.12)), P.L_TIMBER, uvs=.8).rotate((0, 0, 1), r.uniform(-1.2, 1.2)).move(0, -L / 2 + (i + .5) * L / n, 0))
    for y in np.linspace(-L / 2 + .3, L / 2 - .3, 5):
        for s in (-1, 1):
            h = .75 if (int(y * 10) % 2 == 0) else .45
            ps.append(beam((s * (w / 2 + .05), y, -3.0), (s * (w / 2 + .05), y, h), .19, .19, P.TIMBER_DARK, .02))
        ps.append(beam((-w / 2, y, -.16), (w / 2, y, -.16), .14, .14, P.TIMBER_DARK, 0))
    return finish(ps, 10, .8, ground=None)


def rowboat():
    n, m = 11, 9
    R = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        hw = .62 * (1 - abs(t) ** 2.6) + .02
        kz = .30 * abs(t) ** 2.2
        R.append([(hw * math.sin(a), t * 1.75, .52 + kz - (.50 + kz * .3) * math.cos(a) ** .8) for a in np.linspace(-PI / 2, PI / 2, m)])
    hull = loft(np.array(R), closed=False, color=P.TEAL, layer=P.L_TIMBER, uvs=(.9, .9))
    if hull.normals()[m * 5 + 4][2] > 0:
        hull.flip()
    inn = hull.copy().flip()
    inn.V = inn.V * arr(.93, .97, 1) + arr(0, 0, .03)
    inn.C[:, :3] = P.TIMBER
    ps = [hull, inn]
    for s in (-1, 1):
        ps.append(tube([R[i][0 if s < 0 else -1] for i in range(n)], .035, m=5, color=P.CREAM, ref=(0, 0, 1), layer=P.L_TIMBER))
    for y in (-.75, .1, .9):
        ps.append(box(1.12 if abs(y) < .5 else .98, .24, .05, 0, P.TIMBER, P.L_TIMBER).move(0, y, .42))
    return finish(ps, 10, .7, ground=None)


def _stone(h, w, d, seed, lean=(0, 0), hole=False):
    """Weathered monolith; ring-marked like a struck bell."""
    r = np.random.default_rng(seed)
    rows = []
    for t in np.linspace(0, 1, 9):
        k = 1 - .38 * t ** 1.6 + .05 * math.sin(t * 9 + seed)
        rows.append((t, r.uniform(-.04, .04) * w, r.uniform(-.04, .04) * d, w / 2 * k, d / 2 * k, d / 2 * k, 3.2, {}))
    p = torso([(a[0] * h - .5 * (a[0] == 0),) + a[1:] for a in rows], n=11, m=14, color=P.STONE_DARK, layer=P.L_PLAIN, uvs=(.5, .5), cap1=True)
    n = r.uniform(-1, 1, 6)
    p.warp(lambda v: (v[0] + .05 * w * math.sin(v[2] * 2.3 + n[0] * 5) + lean[0] * v[2], v[1] + .05 * d * math.cos(v[2] * 2.9 + n[1] * 5) + lean[1] * v[2], v[2] + (.22 * w * (v[0] / w) * n[2] if v[2] > h * .85 else 0)))
    p.paint(lambda v, c: P.mix(P.mix(c, P.GRASS, .45 * float(smooth((.8 - v[2]) / .8))), P.shade(P.STONE, 1.05), float(smooth((v[2] - h * .55) / (h * .5))) * .7))
    return p


def standing_stone_a():
    p = _stone(3.6, 1.35, .75, 3, (.04, .02))
    ps = [p]
    # three concentric resonance rings cut into the face
    for r in (.20, .33, .46):
        ps.append(revolve([(r - .022, -.02), (r - .015, .02), (r + .015, .02), (r + .022, -.02)], 20, color=P.AMBER, layer=P.L_GLOW).rotate((1, 0, 0), 90).move(.10, -.375, 2.05))
    return finish(ps, 12, 1.0)


def standing_stone_b():
    return finish([_stone(2.7, 1.1, .85, 8, (-.10, .03))], 12, 1.0)


def standing_stone_c():
    a, b = _stone(3.1, .95, .8, 5), _stone(3.0, .95, .8, 6)
    return finish([a.move(-1.15, 0, 0), b.move(1.15, 0, 0), _stone(3.7, .80, .85, 12).rotate((0, 1, 0), 90).move(-1.85, 0, 3.25)], 12, 1.2)


def bell_pin():
    """Quest pickup: bronze clevis pin with a ring head and amber eye. ~0.5 m so it reads at a distance."""
    ps = [revolve([(.0005, 0), (.045, .03), (.05, .10), (.05, .36), (.085, .37), (.085, .42), (.05, .43)], 10, color=P.BRONZE, layer=P.L_METAL)]
    th = np.linspace(0, 2 * PI, 17)
    ps.append(tube([(.095 * math.sin(a), 0, .53 + .095 * math.cos(a)) for a in th], .026, m=6, ref=(0, 1, 0), color=P.BRONZE, layer=P.L_METAL, cap=False))
    ps.append(ellipsoid((0, 0, .53), (.042, .042, .042), 6, 8, color=P.AMBER, layer=P.L_GLOW))
    for z in (.14, .20, .26):
        ps.append(revolve([(.05, z - .012), (.062, z), (.05, z + .012)], 10, color=P.VERDIGRIS, layer=P.L_METAL))
    return bake_ao(merge(ps), rays=10, dist=.2)


def signpost():
    ps = [beam((0, 0, -.4), (0, 0, 2.3), .15, .15, P.TIMBER, .02), small_bell(.24, P.VERDIGRIS).move(0, 0, 2.27)]
    for z, a, c in ((1.95, 20, P.TIMBER), (1.55, 200, P.shade(P.TIMBER, 1.1))):
        ps.append(box(1.05, .06, .26, .01, c, P.L_TIMBER).move(.45, -.06, z).rotate((0, 0, 1), a))
    return finish(ps, 10, .6)


def rock(seed=1, s=1.0):
    p = ellipsoid((0, 0, 0), (1, .8, .62), 6, 9, color=P.STONE_DARK, layer=P.L_PLAIN)
    r = np.random.default_rng(seed)
    q = r.normal(size=(7, 3))
    q /= np.linalg.norm(q, axis=1)[:, None]

    def w(v):
        v = v.copy()
        for d in q:      # chop with planes for faceted, hewn shapes
            k = np.dot(v, d) - r_[tuple(d)]
            if k > 0:
                v -= d * k * .9
        return v
    r_ = {tuple(d): r.uniform(.42, .60) for d in q}
    p.warp(w).scale(s)
    p.paint(lambda v, c: P.mix(P.shade(c, .85), P.shade(P.STONE, 1.05), float(smooth((v[2] / s + .1) / .5))))
    return finish([p], 10, .8, ground=-.12 * s)


def fence():
    ps = []
    for x in (-1.0, 1.0):
        ps.append(beam((x, 0, -.3), (x, 0, 1.05), .13, .13, P.TIMBER_DARK, .02))
    for z in (.42, .82):
        ps.append(beam((-1.12, -.05, z), (1.12, -.05, z + .03), .09, .06, P.TIMBER, 0))
    return finish(ps, 8, .6)


# ------------------------------------------------------------------ foliage
def blade(base, d, h, w, bend, col, tip, seg=2):
    b = np.asarray(base, float)
    d = norm(arr(*d, 0))
    s = arr(-d[1], d[0], 0)
    V, C, A = [], [], []
    for i in range(seg):
        t = i / seg
        c = b + arr(0, 0, h * t) + d * bend * t * t
        V += [c - s * w * (1 - t * .55), c + s * w * (1 - t * .55)]
        C += [P.mix(col, tip, t)] * 2
        A += [t] * 2
    V.append(b + arr(0, 0, h) + d * bend)
    C.append(tip)
    A.append(1)
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(seg - 1)] + [(2 * seg - 2, 2 * seg - 1, 2 * seg)]
    p = Part(V, F, [(0, 0)] * len(V), (1, 1, 1), P.L_PLAIN, N=np.tile(norm(arr(0, 0, 1) + d * .25), (len(V), 1)))
    p.C[:, :3] = C
    p.C[:, 3] = A
    p.AO[:] = [.55 + .45 * a for a in A]
    return p


def grass_tuft(seed=1):
    r = np.random.default_rng(seed)
    ps = []
    for i in range(9):
        a = r.uniform(0, 2 * PI)
        o = r.uniform(.0, .24)
        ps.append(blade((math.cos(a) * o, math.sin(a) * o, -.03), (math.cos(a + r.uniform(-.8, .8)), math.sin(a)), r.uniform(.22, .46), .026, r.uniform(.06, .20), P.shade(P.GRASS, .80), P.shade(P.GRASS, r.uniform(1.10, 1.30))))
    return merge(ps)


def flower_tuft():
    ps = [grass_tuft(5)]
    r = np.random.default_rng(9)
    for i in range(5):
        a, o = r.uniform(0, 6.28), r.uniform(.05, .26)
        x, y, h = math.cos(a) * o, math.sin(a) * o, r.uniform(.34, .52)
        ps.append(blade((x, y, 0), (math.cos(a), math.sin(a)), h, .010, .05, P.shade(P.GRASS, .8), P.GRASS))
        q = small_bell(.13, (P.CREAM, P.hx("E8B7A0"))[i % 2])    # little bell-flowers
        q.move(x + math.cos(a) * .05, y + math.sin(a) * .05, h - .11).wind(1.0)
        q.L[:] = P.L_PLAIN
        ps.append(q)
    return merge(ps)


def reeds():
    r = np.random.default_rng(6)
    ps = []
    for i in range(16):
        a, o = r.uniform(0, 6.28), r.uniform(0, .55)
        ps.append(blade((math.cos(a) * o, math.sin(a) * o, -.3), (math.cos(a), math.sin(a)), r.uniform(1.2, 2.0), .032, r.uniform(.08, .40), P.shade(P.REED, .72), P.shade(P.REED, r.uniform(.95, 1.15)), 3))
    for i in range(4):
        a, o = r.uniform(0, 6.28), r.uniform(0, .4)
        x, y, h = math.cos(a) * o, math.sin(a) * o, r.uniform(1.7, 2.2)
        ps.append(tube([(x, y, -.3), (x, y, h)], .012, m=3, ref=(0, 1, 0), color=P.REED).wind(lambda v: float(np.clip(v[2] / 2, 0, 1))))
        ps.append(limb([((x, y, h - .28), .034, .034, {}), ((x, y, h - .04), .034, .034, {})], n=2, m=6, ref=(0, 1, 0), rnd0=False, cap0=True, cap1=True, color=P.hx("6E4632")).wind(.95))
    return merge(ps)


def leafball(c, r, n, seed, col, w=.42):
    """Canopy volume from leaf cards laid round an ellipsoid; normals follow the volume for soft shading."""
    rg = np.random.default_rng(seed)
    ps = []
    for i in range(n):
        z = 1 - 2 * (i + .5) / n
        a = i * 2.39996 + rg.uniform(-.2, .2)
        d = arr(math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)
        p = np.asarray(c, float) + d * r
        t = norm(np.cross(d, (0, 0, 1)) + rg.normal(size=3) * .3)
        t = norm(t - d * np.dot(t, d))
        b = np.cross(d, t)
        if b[2] > 0:
            b = -b
        t2 = t * w * .5
        L = w * 2.2
        V = [p - t2 - b * L * .4, p + t2 - b * L * .4, p + t2 * 1.0 + b * L * .6 + d * .06, p - t2 + b * L * .6 + d * .06]
        k = rg.uniform(.86, 1.12) * (.78 + .32 * (z + 1) / 2)
        q = Part(V, [(0, 1, 2, 3)], [(0, 1), (1, 1), (1, .35), (0, .35)], P.shade(col, k), L_STRAND, N=np.tile(d, (4, 1)))
        q.C[:, 3] = [.25, .25, .6, .6]
        q.AO[:] = .72 + .28 * (z + 1) / 2
        ps.append(q)
    return ps


def willow(seed=1, H=6.4):
    r = np.random.default_rng(seed)
    bark = P.hx("7C6650")
    ps = []
    lean = arr(r.uniform(-.5, .5), r.uniform(-.3, .3), 0)
    top = arr(0, 0, H * .52) + lean
    tr = limb([((0, 0, -.5), .62, .58, {}), ((.02, 0, .25), .40, .38, {}), (lean * .35 + arr(.08, 0, H * .22), .30, .29, {}), (top, .27, .26, {})], n=9, m=9, color=bark, layer=P.L_TIMBER, uvs=(.6, .4))
    ps.append(tr.wind(0))
    ends = []
    for k in range(5):
        a = k * 2 * PI / 5 + r.uniform(-.3, .3)
        o = arr(math.cos(a), math.sin(a), 0)
        e = top + o * r.uniform(1.3, 1.9) + arr(0, 0, H * r.uniform(.26, .36))
        ends.append(e)
        ps.append(tube([top - arr(0, 0, .3), top + o * .55 + arr(0, 0, H * .14), e], [.20, .14, .06], m=5, n=5, color=bark, layer=P.L_TIMBER).wind(0))
    ends.append(top + arr(0, 0, H * .40))
    trunk = bake_ao(merge(ps), rays=8, dist=1.2, ground=0)
    fs = []
    for i, e in enumerate(ends):
        fs += leafball(e + arr(0, 0, .15), 1.05, 16, seed * 10 + i, P.WILLOW, .62)
    # curtains
    for i in range(74):
        a = i * 2.39996
        k = math.sqrt(r.uniform(.25, 1.0))
        rad = k * 2.95
        z0 = top[2] + H * (.42 - .20 * k * k) + r.uniform(-.2, .1)
        p0 = arr(top[0] + math.cos(a) * rad * .86, top[1] + math.sin(a) * rad * .86, z0)
        o = arr(math.cos(a), math.sin(a), 0)
        ln = min(z0 - r.uniform(.7, 1.9), H * .72)
        w = r.uniform(.24, .34)
        s = arr(-o[1], o[0], 0) * w
        s = rot((0, 0, 1), r.uniform(-50, 50)) @ s
        V, UV, A = [], [], []
        for j in range(4):
            t = j / 3
            c = p0 + o * (.45 * math.sin(t * PI * .5)) + arr(0, 0, .22 * math.sin(t * PI * .8) * (1 - t) - ln * t)
            V += [c - s, c + s]
            UV += [(0, 1 - t), (1, 1 - t)]
            A += [.10 + .90 * t] * 2
        shade_ = r.uniform(.84, 1.10)
        q = Part(V, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)], UV, P.shade(P.WILLOW, shade_), L_STRAND, N=np.tile(norm(o + arr(0, 0, .45)), (8, 1)))
        q.C[:, 3] = A
        q.AO[:] = np.repeat([.80, .88, .95, 1.0], 2) * (.72 + .28 * k)
        fs.append(q)
    return merge([trunk] + fs)


def bush(seed=2):
    ps = []
    for i, (x, y, z, r) in enumerate(((0, 0, .42, .55), (.5, .15, .32, .42), (-.42, .22, .34, .44))):
        ps += leafball((x, y, z), r, 15, seed * 7 + i, P.mix(P.WILLOW, P.VERDIGRIS_DARK, .28), .42)
    return merge(ps)


KIT = dict(lamp_post=lamp_post, chime_pole=chime_pole, chime_line=chime_line, barrel=barrel, crate=crate, mould_stack=mould_stack, jetty=jetty, rowboat=rowboat,
           standing_stone_a=standing_stone_a, standing_stone_b=standing_stone_b, standing_stone_c=standing_stone_c, bell_pin=bell_pin, signpost=signpost,
           rock_a=lambda: rock(1), rock_b=lambda: rock(4), fence=fence)
FOLIAGE = dict(grass_tuft=grass_tuft, flower_tuft=flower_tuft, reeds=reeds, willow_a=lambda: willow(1), willow_b=lambda: willow(4, 5.4), bush=bush)
