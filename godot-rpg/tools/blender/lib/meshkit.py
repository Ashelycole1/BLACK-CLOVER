"""Small procedural modelling kit (numpy). Space: Blender Z-up, characters face -Y, character left = +X.

A Part holds vertices plus every per-vertex channel the game shaders read:
  C  = rgb (sRGB) + alpha (wind weight, or 1 for characters)
  UV = detail UV in metres-ish units, L = detail layer, AO = baked occlusion, W = skin weights (dict)
"""
import math
import numpy as np
from . import palette as P


def arr(*a):
    return np.array(a, dtype=float)


def norm(v):
    v = np.asarray(v, float)
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.where(n < 1e-9, 1, n)


def rot(axis, deg):
    a = math.radians(deg)
    x, y, z = norm(axis)
    c, s = math.cos(a), math.sin(a)
    t = 1 - c
    return np.array([[t*x*x+c, t*x*y-s*z, t*x*z+s*y], [t*x*y+s*z, t*y*y+c, t*y*z-s*x], [t*x*z-s*y, t*y*z+s*x, t*z*z+c]])


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def catmull(ctrl, n):
    """Sample a Catmull-Rom spline through ctrl rows at n points (row index spaced)."""
    c = np.asarray(ctrl, float)
    k = len(c)
    out = []
    for i in range(n):
        u = i / (n - 1) * (k - 1)
        j = min(int(u), k - 2)
        t = u - j
        p1, p2 = c[j], c[j + 1]
        p0 = c[j - 1] if j > 0 else 2 * p1 - p2
        p3 = c[j + 2] if j + 2 < k else 2 * p2 - p1
        out.append(0.5 * ((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)


def mixw(a, b, t):
    out = {k: v * (1 - t) for k, v in a.items()}
    for k, v in b.items():
        out[k] = out.get(k, 0) + v * t
    return out


class Part:
    def __init__(self, V, F, UV=None, color=(1, 1, 1), layer=0, W=None, alpha=1.0, smooth=True, N=None):
        self.V = np.asarray(V, float).reshape(-1, 3)
        n = len(self.V)
        self.F = [tuple(int(i) for i in f) for f in F]
        self.UV = np.zeros((n, 2)) if UV is None else np.asarray(UV, float)
        self.C = np.ones((n, 4))
        self.C[:, :3] = np.asarray(color, float)
        self.C[:, 3] = alpha
        self.L = np.full(n, float(layer))
        self.AO = np.ones(n)
        self.W = [dict(W) for _ in range(n)] if isinstance(W, dict) else (W or [{} for _ in range(n)])
        self.smooth = smooth
        self.N = N
        if not smooth:
            self._split()

    def _split(self):
        idx = [i for f in self.F for i in f]
        F, k = [], 0
        for f in self.F:
            F.append(tuple(range(k, k + len(f))))
            k += len(f)
        self.V, self.UV, self.C, self.L, self.AO = self.V[idx], self.UV[idx], self.C[idx], self.L[idx], self.AO[idx]
        self.W = [dict(self.W[i]) for i in idx]
        self.F = F
        self.N = None

    # --- edits (chainable) ---
    def move(self, *d):
        self.V = self.V + np.asarray(d[0] if len(d) == 1 else d, float)
        return self

    def rotate(self, axis, deg, pivot=(0, 0, 0)):
        R = rot(axis, deg)
        p = np.asarray(pivot, float)
        self.V = (self.V - p) @ R.T + p
        if self.N is not None:
            self.N = self.N @ R.T
        return self

    def scale(self, s, pivot=(0, 0, 0)):
        p = np.asarray(pivot, float)
        self.V = (self.V - p) * np.asarray(s, float) + p
        self.N = None
        return self

    def warp(self, fn):
        self.V = np.array([fn(v) for v in self.V], float)
        self.N = None
        return self

    def paint(self, fn):
        """fn(v, rgb) -> rgb"""
        for i, v in enumerate(self.V):
            self.C[i, :3] = fn(v, tuple(self.C[i, :3]))
        return self

    def weight(self, fn):
        self.W = [fn(v) for v in self.V] if callable(fn) else [dict(fn) for _ in self.V]
        return self

    def wind(self, fn):
        self.C[:, 3] = [fn(v) for v in self.V] if callable(fn) else fn
        return self

    def copy(self):
        q = Part.__new__(Part)
        q.V, q.UV, q.C, q.L, q.AO = self.V.copy(), self.UV.copy(), self.C.copy(), self.L.copy(), self.AO.copy()
        q.W = [dict(w) for w in self.W]
        q.F = list(self.F)
        q.smooth = self.smooth
        q.N = None if self.N is None else self.N.copy()
        return q

    def flip(self):
        self.F = [tuple(reversed(f)) for f in self.F]
        if self.N is not None:
            self.N = -self.N
        return self

    def mirror_x(self, swap=("Left", "Right")):
        q = self.copy()
        q.V[:, 0] *= -1
        if q.N is not None:
            q.N[:, 0] *= -1
        q.F = [tuple(reversed(f)) for f in q.F]
        a, b = swap

        def sw(k):
            return k.replace(a, b) if k.startswith(a) else k.replace(b, a) if k.startswith(b) else k
        q.W = [{sw(k): v for k, v in w.items()} for w in q.W]
        return q

    def normals(self):
        if self.N is not None:
            return self.N
        V = self.V
        key = {}
        ids = np.array([key.setdefault(tuple(np.round(v, 5)), len(key)) for v in V]) if len(V) else np.zeros(0, int)
        acc = np.zeros((len(key), 3))
        for f in self.F:
            p = V[list(f)]
            n = np.zeros(3)
            for i in range(1, len(f) - 1):
                n += np.cross(p[i] - p[0], p[i + 1] - p[0])
            for i in f:
                acc[ids[i]] += n
        return norm(acc)[ids]

    def tris(self):
        return sum(len(f) - 2 for f in self.F)


def merge(parts):
    parts = [p for p in parts if p is not None]
    out = Part(np.zeros((0, 3)), [])
    k = 0
    F = []
    for p in parts:
        F += [tuple(i + k for i in f) for f in p.F]
        k += len(p.V)
    out.V = np.concatenate([p.V for p in parts])
    out.UV = np.concatenate([p.UV for p in parts])
    out.C = np.concatenate([p.C for p in parts])
    out.L = np.concatenate([p.L for p in parts])
    out.AO = np.concatenate([p.AO for p in parts])
    out.N = np.concatenate([p.normals() for p in parts])
    out.W = [w for p in parts for w in p.W]
    out.F = F
    return out


def loft(rings, color=(1, 1, 1), layer=0, closed=True, cap0=False, cap1=False, W=None, uvs=(1, 1), alpha=1.0, smooth=True):
    """rings: (n, m, 3). W: list of n weight dicts, or one dict. Outward faces when rings run counter-clockwise going up."""
    R = np.asarray(rings, float)
    n, m = R.shape[:2]
    if closed:
        R = np.concatenate([R, R[:, :1]], axis=1)
    mm = R.shape[1]
    # u from the widest ring keeps texel density even; v is centre-line length
    seg = np.linalg.norm(np.diff(R, axis=1), axis=2)
    wide = seg[np.argmax(seg.sum(axis=1))]
    u = np.concatenate([[0], np.cumsum(wide)])
    cl = R.mean(axis=1)
    d = np.linalg.norm(np.diff(R, axis=0), axis=2).mean(axis=1)
    v = np.concatenate([[0], np.cumsum(d)])
    V, UV, F, WW = [], [], [], []
    for i in range(n):
        for j in range(mm):
            V.append(R[i, j])
            UV.append((u[j] * uvs[0], v[i] * uvs[1]))
            WW.append(dict(W[i]) if isinstance(W, list) else dict(W or {}))
    for i in range(n - 1):
        for j in range(mm - 1):
            a, b = i * mm + j, i * mm + j + 1
            F.append((a, b, b + mm, a + mm))
    for flag, i, rev in ((cap0, 0, True), (cap1, n - 1, False)):
        if flag:
            c = len(V)
            V.append(cl[i])
            UV.append((u[-1] * .5 * uvs[0], v[i] * uvs[1]))
            WW.append(dict(W[i]) if isinstance(W, list) else dict(W or {}))
            for j in range(mm - 1):
                a, b = i * mm + j, i * mm + j + 1
                F.append((c, b, a) if rev else (c, a, b))
    # drop degenerate quads (poles)
    V = np.array(V)
    G = []
    for f in F:
        g = []
        for i in f:
            if not any(np.allclose(V[i], V[k], atol=1e-7) for k in g):
                g.append(i)
        if len(g) >= 3:
            G.append(tuple(g))
    return Part(V, G, UV, color, layer, WW, alpha, smooth)


def ring(c, rx, yf, yb=None, e=2.0, m=16, rotz=0.0):
    """Horizontal superellipse ring; yf = front (-Y) radius, yb = back radius."""
    yb = yf if yb is None else yb
    th = np.arange(m) / m * 2 * np.pi - np.pi / 2
    co, si = np.cos(th), np.sin(th)
    p = 2.0 / e
    x = rx * np.sign(co) * np.abs(co) ** p
    y = np.where(si < 0, yf, yb) * np.sign(si) * np.abs(si) ** p
    out = np.stack([x, y, np.zeros(m)], axis=1)
    if rotz:
        out = out @ rot((0, 0, 1), rotz).T
    return out + np.asarray(c, float)


def torso(rows, n=16, m=20, **k):
    """rows: (z, cx, cy, rx, yf, yb, e, weights). Interpolated vertical loft."""
    num = catmull([r[:7] for r in rows], n)
    rings, W = [], []
    for i, r in enumerate(num):
        z, cx, cy, rx, yf, yb, e = r
        rings.append(ring((cx, cy, z), max(rx, 1e-5), max(yf, 1e-5), max(yb, 1e-5), e, m))
        u = i / (n - 1) * (len(rows) - 1)
        j = min(int(u), len(rows) - 2)
        W.append(mixw(rows[j][7], rows[j + 1][7], u - j))
    return loft(rings, W=W, **k)


def frames(pts, ref=(0, 1, 0)):
    """Parallel-transport frames along a polyline: tangent, side, up."""
    pts = np.asarray(pts, float)
    T = norm(np.gradient(pts, axis=0))
    r = np.asarray(ref, float)
    s = norm(np.cross(T[0], r))
    if np.linalg.norm(np.cross(T[0], r)) < 1e-4:
        s = norm(np.cross(T[0], (1, 0.01, 0)))
    S = [s]
    for i in range(1, len(T)):
        s = S[-1] - T[i] * np.dot(S[-1], T[i])
        S.append(norm(s))
    S = np.array(S)
    return T, S, np.cross(S, T)


def limb(rows, n=12, m=12, ref=(0, 1, 0), rnd0=False, rnd1=False, **k):
    """rows: ((x,y,z), r_side, r_up, weights). Swept elliptical tube. rnd = rounded end."""
    num = catmull([list(r[0]) + [r[1], r[2]] for r in rows], n)
    W = []
    for i in range(n):
        u = i / (n - 1) * (len(rows) - 1)
        j = min(int(u), len(rows) - 2)
        W.append(mixw(rows[j][3], rows[j + 1][3], u - j))
    P0 = num[:, :3]
    T, S, U = frames(P0, ref)
    th = np.arange(m) / m * 2 * np.pi
    rings = []
    for i in range(n):
        rings.append(P0[i] + np.outer(np.cos(th), S[i]) * num[i, 3] + np.outer(np.sin(th), U[i]) * num[i, 4])

    def cap(i, sgn):
        r = min(num[i, 3], num[i, 4])
        extra = []
        for a in (35, 65, 89.5):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            extra.append(P0[i] + sgn * T[i] * r * s + (rings[i] - P0[i]) * c)
        return extra
    e0 = cap(0, -1)[::-1] if rnd0 else []
    e1 = cap(n - 1, 1) if rnd1 else []
    rings = e0 + rings + e1
    W = [W[0]] * len(e0) + W + [W[-1]] * len(e1)
    rings = np.array(rings)
    # orient outward: S x U relative to T decides winding
    if np.dot(np.cross(S[0], U[0]), T[0]) < 0:
        rings = rings[:, ::-1]
    return loft(rings, W=W, **k)


def tube(pts, r, m=6, n=None, ref=(0, 0, 1), cap=True, **k):
    """Constant or tapered round tube through pts. r: number or list per control point."""
    pts = np.asarray(pts, float)
    rr = np.full(len(pts), r, float) if np.isscalar(r) else np.asarray(r, float)
    w = k.pop("W", {})
    ww = w if isinstance(w, list) else [w] * len(pts)
    return limb([(p, q, q, x) for p, q, x in zip(pts, rr, ww)], n=n or len(pts), m=m, ref=ref, cap0=cap, cap1=cap, **k)


def clump(pts, width, thick, out, n=9, W=None, color=P.HAIR, tip=None, layer=P.L_HAIR, ridge=0.55, curl=0.0, **k):
    """Sculpted hair clump: lens section with a raised ridge, tapered along width profile.
    pts: control points; width: control widths; out: outward hint vector or list of them."""
    pts = np.asarray(pts, float)
    c = catmull(pts, n)
    w = np.maximum(catmull(np.asarray(width, float)[:, None], n)[:, 0], 0.0006)
    o = np.asarray(out, float)
    o = np.repeat(o[None], n, 0) if o.ndim == 1 else catmull(o, n)
    T = norm(np.gradient(c, axis=0))
    U = norm(o - T * np.sum(o * T, axis=1, keepdims=True))
    S = np.cross(U, T)
    prof = np.array([(-1, -.10), (-.62, .55 * ridge + .2), (0, 1.0), (.62, .55 * ridge + .2), (1, -.10), (0, -.42)])
    rings = []
    for i in range(n):
        t = thick * (w[i] / w.max()) ** .6
        tw = curl * i / (n - 1)
        s = S[i] * math.cos(tw) + U[i] * math.sin(tw)
        u = U[i] * math.cos(tw) - S[i] * math.sin(tw)
        rings.append([c[i] + s * a * w[i] + u * b * t for a, b in prof])
    WW = W
    if isinstance(W, list):
        WW = []
        for i in range(n):
            q = i / (n - 1) * (len(W) - 1)
            j = min(int(q), len(W) - 2)
            WW.append(mixw(W[j], W[j + 1], q - j))
    p = loft(np.array(rings), W=WW, color=color, layer=layer, cap0=True, cap1=True, **k)
    mm = len(prof) + 1
    for i in range(n * mm):
        t = (i // mm) / (n - 1)
        p.UV[i] = ((i % mm) / 6.0, t)
        if tip is not None:
            p.C[i, :3] = P.mix(color, tip, smooth(t) if not isinstance(t, np.ndarray) else t)
    # outward check
    N = p.normals()
    if np.mean(np.sum(N[:n*mm] * (p.V[:n*mm] - np.repeat(c, mm, 0)), axis=1)) < 0:
        p.flip()
        p.N = None
    return p


def fix_out(p, centre=None):
    """Make winding point away from centre (convex-ish parts)."""
    c = p.V.mean(axis=0) if centre is None else np.asarray(centre, float)
    p.N = None
    s = 0
    for f in p.F:
        q = p.V[list(f)]
        s += np.dot(np.cross(q[1] - q[0], q[2] - q[0]), q.mean(axis=0) - c)
    if s < 0:
        p.F = [tuple(reversed(f)) for f in p.F]
    return p


def revolve(profile, seg=24, a0=0, a1=360, sx=1.0, **k):
    """profile: [(r, z)...] from bottom to top, outward-facing."""
    full = abs(a1 - a0) >= 359.9
    th = np.radians(a0 + (a1 - a0) * np.arange(seg if full else seg + 1) / seg)
    rings = [[(r * math.cos(t) * sx, r * math.sin(t), z) for t in th] for r, z in profile]
    return loft(np.array(rings), closed=full, **k)


def box(sx, sy, sz, bevel=0.0, color=(1, 1, 1), layer=0, uvs=1.0, W=None, center=True, **k):
    """Box centred on the origin (or resting on z=0). Bevelled boxes keep flat faces with soft edges."""
    h = np.array([sx, sy, sz]) / 2
    b = min(bevel, h.min() * .95)
    V, F, N, UV = [], [], [], []
    ids = {}
    for ax in range(3):
        for s in (-1, 1):
            u, v = [i for i in range(3) if i != ax]
            if (ax == 1) != (s < 0):
                u, v = v, u
            f = []
            for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = np.zeros(3)
                p[ax] = s * h[ax]
                p[u] = a * (h[u] - b)
                p[v] = c * (h[v] - b)
                nn = np.zeros(3)
                nn[ax] = s
                sg = np.sign(p)
                ids[(ax, tuple(int(q) for q in sg))] = len(V)
                f.append(len(V))
                V.append(p)
                N.append(nn)
                q = [i for i in range(3) if i != ax]
                UV.append((p[q[0]] * uvs, p[q[1]] * uvs) if ax != 2 else (p[0] * uvs, p[1] * uvs))
            F.append(tuple(f))
    if b > 0:
        for a in range(3):
            o1, o2 = (a + 1) % 3, (a + 2) % 3
            for s1 in (-1, 1):
                for s2 in (-1, 1):
                    c = [0, 0, 0]
                    c[o1], c[o2] = s1, s2
                    c0, c1 = list(c), list(c)
                    c0[a], c1[a] = -1, 1
                    F.append((ids[(o1, tuple(c0))], ids[(o1, tuple(c1))], ids[(o2, tuple(c1))], ids[(o2, tuple(c0))]))
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1):
                    F.append(tuple(ids[(a, (x, y, z))] for a in range(3)))
    V = np.array(V)
    G = []
    for f in F:
        q = V[list(f)]
        nrm = np.cross(q[1] - q[0], q[2] - q[0])
        G.append(tuple(reversed(f)) if np.dot(nrm, q.mean(axis=0)) < 0 else f)
    p = Part(V, G, np.array(UV), color, layer, W, N=np.array(N), **k)
    if not center:
        p.move(0, 0, h[2])
    return p


def ellipsoid(c, r, n=8, m=12, **k):
    rr = np.asarray(r if not np.isscalar(r) else (r, r, r), float)
    th = np.linspace(-90, 90, n + 1)
    rings = []
    for a in np.radians(th):
        q = np.arange(m) / m * 2 * np.pi
        rings.append(np.stack([np.cos(q) * math.cos(a), np.sin(q) * math.cos(a), np.full(m, math.sin(a))], 1) * rr)
    return loft(np.array(rings), **k).move(c)


def bake_ao(p, rays=20, dist=1.2, ground=None, strength=0.85, bias=0.004, both=False):
    """Per-vertex occlusion by ray casting (mathutils BVH)."""
    from mathutils.bvhtree import BVHTree
    V = [tuple(v) for v in p.V]
    F = list(p.F)
    if ground is not None:
        k = len(V)
        V += [(-60, -60, ground), (60, -60, ground), (60, 60, ground), (-60, 60, ground)]
        F += [(k, k + 1, k + 2, k + 3)]
    tree = BVHTree.FromPolygons(V, F)
    N = p.normals()
    g = (1 + 5 ** .5) / 2
    i = np.arange(rays) + .5
    z = np.sqrt(i / rays)
    ph = 2 * np.pi * i / g
    s = np.sqrt(1 - z * z)
    D = np.stack([np.cos(ph) * s, np.sin(ph) * s, z], 1)
    cache = {}
    for q in range(len(p.V)):
        key = (tuple(np.round(p.V[q], 4)), tuple(np.round(N[q], 2)))
        if key in cache:
            p.AO[q] = cache[key]
            continue
        nn = N[q]
        t = norm(np.cross(nn, (0.3, 0.9, 0.31) if abs(nn[1]) < .9 else (1, 0, 0)))
        b = np.cross(nn, t)
        W = D @ np.stack([t, b, nn])
        o = p.V[q] + nn * bias
        occ = 0.0
        for d in W:
            hit = tree.ray_cast(tuple(o), tuple(d), dist)
            if hit[0] is not None:
                occ += 1 - (hit[3] / dist) * .7
        p.AO[q] = cache[key] = 1 - strength * occ / rays
    return p
