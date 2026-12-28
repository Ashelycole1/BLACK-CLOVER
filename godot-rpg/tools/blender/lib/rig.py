"""Humanoid skeleton (names follow Godot's SkeletonProfileHumanoid) and the pose solver.

Poses are authored in readable terms (hips offset, chest twist, where the hammer is, where the feet are);
two-bone IK turns them into bone rotations, so hands stay on the haft and feet stay planted.
"""
import math
import numpy as np
from .meshkit import rot, norm, arr

PARENT = {
    "Hips": None, "Spine": "Hips", "Chest": "Spine", "UpperChest": "Chest", "Neck": "UpperChest", "Head": "Neck",
}
for S in ("Left", "Right"):
    PARENT.update({
        S + "Shoulder": "UpperChest", S + "UpperArm": S + "Shoulder", S + "LowerArm": S + "UpperArm",
        S + "Hand": S + "LowerArm", S + "Fingers": S + "Hand", S + "HandSocket": S + "Hand",
        S + "UpperLeg": "Hips", S + "LowerLeg": S + "UpperLeg", S + "Foot": S + "LowerLeg", S + "Toes": S + "Foot",
    })


class Skeleton:
    """d: joint positions for the character's left side + centre line. extra: [(name, parent, head, tail)]."""

    def __init__(self, d, extra=()):
        self.d = d
        self.parent = dict(PARENT)
        H = self.head = {}
        T = self.tail = {}
        c = lambda z, y=0.0: arr(0, y, z)
        H["Hips"], T["Hips"] = c(d["hips"][1], d["hips"][0]), c(d["spine"][1], d["spine"][0])
        for a, b in (("Spine", "chest"), ("Chest", "upperchest"), ("UpperChest", "neck"), ("Neck", "head")):
            k = a.lower()
            H[a], T[a] = c(d[k][1], d[k][0]), c(d[b][1], d[b][0])
        H["Head"] = c(d["head"][1], d["head"][0])
        T["Head"] = H["Head"] + arr(0, 0, d["headlen"])
        for S, sx in (("Left", 1), ("Right", -1)):
            m = lambda p: arr(p[0] * sx, p[1], p[2])
            sh, ua, el, wr = m(d["clav"]), m(d["shoulder"]), m(d["elbow"]), m(d["wrist"])
            H[S + "Shoulder"], T[S + "Shoulder"] = sh, ua
            H[S + "UpperArm"], T[S + "UpperArm"] = ua, el
            H[S + "LowerArm"], T[S + "LowerArm"] = el, wr
            hd = norm(wr - el)
            g = arr(0, -1, 0)
            g = norm(g - hd * np.dot(g, hd))
            n = np.cross(hd, g) if sx > 0 else np.cross(g, hd)   # palm normal, faces the body
            n = n if n[0] * sx < 0 else -n
            hl = d["handlen"]
            H[S + "Hand"], T[S + "Hand"] = wr, wr + hd * hl * .55
            H[S + "Fingers"], T[S + "Fingers"] = wr + hd * hl * .55, wr + hd * hl
            sock = wr + hd * hl * d.get("sock", .60) + n * d.get("palm", .028)
            H[S + "HandSocket"], T[S + "HandSocket"] = sock, sock + g * .08
            setattr(self, S.lower() + "_hand", dict(h=hd, g=g, n=n, off=sock - wr))
            hp, kn, an, to = m(d["hip"]), m(d["knee"]), m(d["ankle"]), m(d["toe"])
            H[S + "UpperLeg"], T[S + "UpperLeg"] = hp, kn
            H[S + "LowerLeg"], T[S + "LowerLeg"] = kn, an
            H[S + "Foot"], T[S + "Foot"] = an, to
            H[S + "Toes"], T[S + "Toes"] = to, to + arr(0, -.06, 0)
        for n, p, a, b in extra:
            self.parent[n] = p
            H[n], T[n] = np.asarray(a, float), np.asarray(b, float)
        self.names = list(H)
        # parents first
        order, seen = [], set()

        def visit(b):
            if b in seen:
                return
            if self.parent[b]:
                visit(self.parent[b])
            seen.add(b)
            order.append(b)
        for b in self.names:
            visit(b)
        self.order = order


def euler(p):
    """(pitch, yaw, roll) degrees. +pitch leans forward, +yaw turns to the character's left, +roll leans left."""
    return rot((0, 0, 1), p[1]) @ rot((1, 0, 0), p[0]) @ rot((0, 1, 0), p[2])


DEFAULT = dict(
    hips=(0, 0, 0), hips_r=(0, 0, 0), spine_r=(0, 0, 0), chest_r=(0, 0, 0), neck_r=(0, 0, 0), head_r=(0, 0, 0),
    lf=(0, 0, 0), rf=(0, 0, 0), lf_r=(0, 0), rf_r=(0, 0), knee_l=12, knee_r=12,
    grip=(-.2, -.1, -.3), haft=(0, -1, 0), lh_on=0.0, lh_off=-.38, armed=1.0,
    lh=(.3, 0, -.5), rh=(-.3, 0, -.5), le=(.35, .6, -.6), re=(-.35, .6, -.6), l_twist=0.0, r_twist=0.0,
    l_open=.35, r_open=0.0, sh_l=0.0, sh_r=0.0, extra=0.0, spin=0.0)


def _frame(d, pole):
    d = norm(d)
    n = norm(np.cross(d, pole))
    return np.stack([d, n, np.cross(d, n)], 1)


def solve(sk, pose):
    """Return {bone: (D 3x3 world delta rotation, head position)}."""
    p = dict(DEFAULT)
    p.update(pose)
    d = sk.d
    D, X = {}, {}
    H = sk.head

    def child(b, local=np.eye(3)):
        q = sk.parent[b]
        X[b] = X[q] + D[q] @ (H[b] - H[q])
        D[b] = D[q] @ local

    X["Hips"] = H["Hips"] + arr(*p["hips"])
    D["Hips"] = euler(p["hips_r"])
    child("Spine", euler(p["spine_r"]))
    cr = np.asarray(p["chest_r"], float)
    child("Chest", euler(cr * .5))
    child("UpperChest", euler(cr * .5))
    child("Neck", euler(p["neck_r"]))
    child("Head", euler(p["head_r"]))
    U, XU = D["UpperChest"], X["UpperChest"]
    haft = norm(U @ np.asarray(p["haft"], float))
    grip = XU + U @ np.asarray(p["grip"], float)

    def ik(a, b, c, target, pole, bones):
        """Two-bone IK for chain heads a->b->c."""
        A, B = bones
        S = X[A]
        l1, l2 = np.linalg.norm(H[b] - H[a]), np.linalg.norm(H[c] - H[b])
        v = target - S
        L = min(np.linalg.norm(v), (l1 + l2) * .9985)
        v = norm(v)
        pole = norm(pole - v * np.dot(pole, v))
        ca = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)
        el = S + v * l1 * ca + pole * l1 * math.sqrt(max(0, 1 - ca * ca))
        wr = S + v * L
        rd1, rd2 = H[b] - H[a], H[c] - H[b]
        rp = sk_pole[A]
        D[A] = _frame(el - S, pole) @ _frame(rd1, rp).T
        X[B] = el
        D[B] = _frame(wr - el, pole) @ _frame(rd2, rp).T
        return wr, norm(wr - el)

    sk_pole = {}
    for S, sx in (("Left", 1), ("Right", -1)):
        sk_pole[S + "UpperArm"] = arr(.12 * sx, 1, 0)
        sk_pole[S + "UpperLeg"] = arr(0, -1, 0)
        child(S + "Shoulder", rot((0, 1, 0), (-1 if sx > 0 else 1) * p["sh_l" if sx > 0 else "sh_r"]))
        child(S + "UpperArm")
        rest = getattr(sk, S.lower() + "_hand")
        F0 = np.stack([rest["h"], rest["g"], rest["n"]], 1)
        free = XU + U @ np.asarray(p["lh" if sx > 0 else "rh"], float)
        on = p["lh_on"] if sx > 0 else p["armed"]
        gp = grip + haft * (p["lh_off"] if sx > 0 else 0.0)
        tw = p["l_twist" if sx > 0 else "r_twist"]
        pole = U @ np.asarray(p["le" if sx > 0 else "re"], float)
        X[S + "LowerArm"] = X[S + "UpperArm"]
        wrist = free
        fd = norm(free - X[S + "UpperArm"])
        DH = None
        for _ in range(8):
            # free hand: follows the forearm, thumb forward, optional twist
            gf = U @ (rot((0, 0, 1), 0) @ arr(0, -1, 0))
            gf = gf - fd * np.dot(gf, fd)
            if np.linalg.norm(gf) < .15:
                gf = U @ arr(0, 0, 1) - fd * np.dot(U @ arr(0, 0, 1), fd)
            gf = rot(fd, tw) @ norm(gf)
            s = np.sign(np.dot(np.cross(rest["h"], rest["g"]), rest["n"]))
            Ff = np.stack([fd, gf, s * np.cross(fd, gf)], 1)
            if on > 0:
                g = haft
                hh = fd - g * np.dot(fd, g)
                hh = norm(hh) if np.linalg.norm(hh) > 1e-3 else norm(np.cross(g, (0, 0, 1)))
                Fg = np.stack([hh, g, s * np.cross(hh, g)], 1)
                if on < 1:
                    M = Ff * (1 - on) + Fg * on
                    a = norm(M[:, 0])
                    b = norm(M[:, 1] - a * np.dot(a, M[:, 1]))
                    Fg = np.stack([a, b, s * np.cross(a, b)], 1)
                DH = Fg @ F0.T
                wrist = free * (1 - on) + (gp - DH @ rest["off"]) * on
            else:
                DH = Ff @ F0.T
                wrist = free
            wr, fd = ik(S + "UpperArm", S + "LowerArm", S + "Hand", wrist, pole, (S + "UpperArm", S + "LowerArm"))
        X[S + "Hand"] = wr
        D[S + "Hand"] = DH
        op = p["l_open" if sx > 0 else "r_open"]
        child(S + "Fingers", rot(rest["g"], (-60 if sx < 0 else 60) * op * d.get("open_sign", 1)))
        # the hammer can turn about its own haft inside the grip so the striking face leads
        child(S + "HandSocket", rot(rest["g"], p["spin"] if sx < 0 else 0.0))
        # legs
        k = "lf" if sx > 0 else "rf"
        an0 = H[S + "Foot"]
        pitch, yaw = p[k + "_r"]
        flat = an0 + np.asarray(p[k], float)
        Ry = rot((0, 0, 1), yaw)
        R = Ry @ rot((1, 0, 0), pitch)
        ball = H[S + "Toes"].copy()
        ball[2] = 0
        heel = an0 + arr(0, .045, 0)
        heel[2] = 0
        pv = (ball if pitch > 0 else heel) - an0
        ankle = flat + Ry @ pv - R @ pv
        child(S + "UpperLeg")
        out = p["knee_l" if sx > 0 else "knee_r"] * sx
        pole = rot((0, 0, 1), p["hips_r"][1] * .5 + yaw * .5 + out) @ arr(0, -1, 0)
        wr, _ = ik(S + "UpperLeg", S + "LowerLeg", S + "Foot", ankle, pole, (S + "UpperLeg", S + "LowerLeg"))
        X[S + "Foot"] = wr
        D[S + "Foot"] = R
        lift = max(0.0, 1 - max(0, p[k][2]) / .05)
        child(S + "Toes", rot((1, 0, 0), -min(max(pitch, 0), 45) * lift))
    for b in sk.order:
        if b not in D:
            child(b, rot((1, 0, 0), p["extra"]))
    return {b: (D[b], X[b]) for b in sk.order}


# --- clip authoring ---
def _get(p, k):
    return np.atleast_1d(np.asarray(p.get(k, DEFAULT[k]), float))


def keyed(keys, loop=False):
    """keys: [(time, pose[, ease])]; pose dicts inherit every value from the previous key.
    ease: 'smooth' | 'in' | 'out' | 'lin' | 'snap' describes the approach INTO that key."""
    full, cur = [], dict(DEFAULT)
    for k in keys:
        cur = dict(cur)
        cur.update(k[1])
        full.append((k[0], cur, k[2] if len(k) > 2 else "smooth"))
    ez = {"smooth": lambda t: t * t * (3 - 2 * t), "in": lambda t: t ** 2.4, "out": lambda t: 1 - (1 - t) ** 2.4,
          "lin": lambda t: t, "snap": lambda t: 1 - (1 - t) ** 4}

    def fn(t):
        if t <= full[0][0]:
            return full[0][1]
        for a, b in zip(full, full[1:]):
            if t <= b[0]:
                u = ez[b[2]]((t - a[0]) / (b[0] - a[0]))
                out = {}
                for k in DEFAULT:
                    v = _get(a[1], k) * (1 - u) + _get(b[1], k) * u
                    out[k] = v if len(v) > 1 else float(v[0])
                return out
        return full[-1][1]
    return fn


def add_pose(p, **k):
    q = dict(DEFAULT)
    q.update(p)
    for a, b in k.items():
        v = np.atleast_1d(np.asarray(q[a], float)) + np.atleast_1d(np.asarray(b, float))
        q[a] = v if len(v) > 1 else float(v[0])
    return q
