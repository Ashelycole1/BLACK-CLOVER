"""Head surface shared by all human characters, plus the painted face sheet (drawn in head-space metres)."""
import math
import os
import numpy as np
from . import palette as P
from .meshkit import loft, catmull, arr, norm


class Head:
    """rows: (z 0..1, half-width, front, back, exponent). Origin = under the chin centre."""

    def __init__(self, origin, height, rows, nose=(.30, .013, .0085, .020), socket=(.032, .46, .004), scale=1.0):
        self.o, self.h, self.rows, self.nose, self.socket, self.s = np.asarray(origin, float), height, rows, nose, socket, scale
        z = [r[0] for r in rows]
        t = np.linspace(0, 1, 200)
        c = catmull([r for r in rows], 200)
        self.tab = c[np.argsort(c[:, 0], kind="stable")]

    def dims(self, z):
        t = self.tab
        return [float(np.interp(z, t[:, 0], t[:, k])) * (self.s if k < 4 else 1) for k in (1, 2, 3, 4)]

    def local(self, az, z, off=0.0):
        """az degrees from the front (+ = character's left); z 0..1. Returns head-space point."""
        w, f, b, e = self.dims(min(max(z, 0), 1))
        a = math.radians(az)
        s, c = math.sin(a), math.cos(a)
        p = 2 / e
        x = (w + off) * math.copysign(abs(s) ** p, s)
        r = (f if c > 0 else b) + off
        y = -r * math.copysign(abs(c) ** p, c)
        zz = z * self.h
        if off == 0.0 and c > 0:
            nz, na, sx, sz = self.nose
            dz = (z - nz) * self.h
            k = math.exp(-(x / sx) ** 2) * math.exp(-(dz / (sz if dz > 0 else sz * .45)) ** 2)
            y -= na * k
            ex, ez, ed = self.socket
            y += ed * math.exp(-((abs(x) - ex) / .018) ** 2 - ((z - ez) * self.h / .016) ** 2)
            y -= .0022 * math.exp(-(x / .014) ** 2 - ((z - .165) * self.h / .007) ** 2)
        return arr(x, y, zz)

    def at(self, az, z, off=0.0):
        return self.o + self.local(az, z, off)

    def mesh(self, skin, W, uvrect, half=.105, n=22, m=30):
        """uvrect = (u0, v0, size) region of the character sheet that holds the face, spanning +-half metres."""
        zs = np.concatenate([np.linspace(0, .12, 4), np.linspace(.15, .55, 12), np.linspace(.62, 1, n - 16)])
        az = np.concatenate([np.linspace(-60, 60, 19)[:-1], np.linspace(60, 300, m - 18 + 1)[:-1]])
        R = np.array([[self.local(a, z) for a in az] for z in zs])
        p = loft(R, color=skin, layer=P.L_FACE, W=W, cap0=True, cap1=True)
        u0, v0, sz = uvrect
        for i, v in enumerate(p.V):
            u = .5 + v[0] / (2 * half)
            q = .5 + (v[2] - self.h * .42) / (2 * half)
            front = v[1] < 0.004
            if not front or not (0.01 < u < .99 and 0.01 < q < .99):
                p.L[i] = P.L_PLAIN
            p.UV[i] = (u0 + np.clip(u, 0, 1) * sz, v0 + np.clip(q, 0, 1) * sz)
        # one layer per face: anything touching a plain vertex becomes plain via a split seam at the ear line
        return p.move(self.o)


def paint_face(path, h, spec, half=.105, size=1024, half_only=False):
    """Two frames side by side: eyes open, eyes shut. RGBA decal in head metres (drawn 3x and reduced)."""
    from PIL import Image, ImageDraw, ImageFilter
    K = 3
    S = size * K
    sheet = Image.new("RGBA", (size * 2, size), (0, 0, 0, 0))

    def col(c, a=255):
        return tuple(int(x * 255) for x in c) + (a,)
    for frame in (0, 1):
        base = Image.new("RGBA", (S, S), col(spec["skin"], 0))

        def px(x, z):
            return ((.5 + x / (2 * half)) * S, (1 - (.5 + (z * h - h * .42) / (2 * half))) * S)
        mm = S / (2 * half) / 1000.0

        def layer(fn, blur=0):
            nonlocal base
            im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
            fn(ImageDraw.Draw(im), im)
            if blur:
                # premultiplied blur keeps edge colours clean
                a = np.asarray(im).astype(float)
                a[..., :3] *= a[..., 3:] / 255
                pm = [Image.fromarray(a[..., i].astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur * mm)) for i in range(4)]
                b = np.stack([np.asarray(q).astype(float) for q in pm], -1)
                b[..., :3] = np.where(b[..., 3:] > 0, b[..., :3] * 255 / np.maximum(b[..., 3:], 1), 0)
                im = Image.fromarray(np.clip(b, 0, 255).astype(np.uint8), "RGBA")
            base = Image.alpha_composite(base, im)

        def spl(pts, n=40):
            return [tuple(q) for q in catmull([px(*p) for p in pts], n)]

        def stroke(d, pts, widths, c):
            q = catmull([list(px(*p)) + [w * mm] for p, w in zip(pts, widths)], 70)
            for x, y, w in q:
                r = max(w, .05 * mm) / 2
                d.ellipse((x - r, y - r, x + r, y + r), fill=c)
        E = spec["eye"]
        # blush, nose and freckles
        for sx in (-1, 1):
            if spec.get("blush"):
                layer(lambda d, im: d.ellipse((*px(sx * .052 - .014, E["z"] - .115), *px(sx * .052 + .014, E["z"] - .185)), fill=col(spec["blush"], 90)), 4)
            for fx, fz in spec.get("freckles", ()):
                layer(lambda d, im: d.ellipse((*[q - .75 * mm for q in px(sx * fx, fz)], *[q + .75 * mm for q in px(sx * fx, fz)]), fill=col(spec["freckle"], 150)))
        layer(lambda d, im: stroke(d, [(.0045, spec["nose_z"] - .012), (.001, spec["nose_z"] - .025), (-.003, spec["nose_z"] - .02)], [.5, 1.5, .5], col(spec["line_soft"], 200)))
        for sx in (-1, 1):
            cx, cz, w, hh = E["x"], E["z"], E["w"], E["h"]
            f = lambda x, z: (sx * (cx + x * w), cz + z * hh / h)
            top = [f(-.95, -.12), f(-.72, .50), f(-.15, .86), f(.45, .86), f(.92, .52), f(1.10, .08)]
            bot = [f(-.95, -.12), f(-.62, -.72), f(0, -.94), f(.55, -.80), f(1.10, .08)]
            if frame == 0:
                white = spl(top) + spl(bot)[::-1]
                mask = Image.new("L", (S, S), 0)
                ImageDraw.Draw(mask).polygon(white, fill=255)
                eye = Image.new("RGBA", (S, S), (0, 0, 0, 0))
                d = ImageDraw.Draw(eye)
                d.polygon(white, fill=col(E.get("white", (.99, .985, .96))))
                ix, iz = f(E.get("look", -.02), .02)
                rx, rz = E["iris_r"] * w, E["iris_r"] * w * 1.20 / h
                n = 46
                for i in range(n):   # vertical iris gradient
                    t = i / n
                    c = P.mix(E["iris_dark"], E["iris"], min(1, t * 1.5)) if t < .62 else P.mix(E["iris"], E["iris_light"], (t - .62) / .38)
                    z1 = iz + rz * (1 - 2 * t)
                    z0 = iz + rz * (1 - 2 * (t + 1.0 / n)) - .001
                    k = math.sqrt(max(0, 1 - ((z1 + z0) / 2 - iz) ** 2 / rz ** 2)) * rx
                    a, b = px(ix - k, z1), px(ix + k, z0)
                    d.rectangle((a[0], a[1], b[0], b[1]), fill=col(c))
                a, b = px(ix - rx, iz + rz), px(ix + rx, iz - rz)
                d.ellipse((*a, *b), outline=col(P.shade(E["iris_dark"], .7)), width=int(1.1 * mm))
                a, b = px(ix - rx * .42, iz + rz * .42), px(ix + rx * .42, iz - rz * .46)
                d.ellipse((*a, *b), fill=col(P.shade(E["iris_dark"], .45)))
                # lid shadow over the white and iris
                sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
                ImageDraw.Draw(sh).polygon(spl(top) + spl([(x, z - .30 * hh / h) for x, z in top])[::-1], fill=col(E["iris_dark"], 95))
                eye = Image.alpha_composite(eye, sh)
                d = ImageDraw.Draw(eye)
                # highlights share one light direction on both eyes
                for ox, oz, r in ((-.40, .42, .30), (.36, -.46, .15)):
                    q = px(ix + ox * rx, iz + oz * rz)
                    d.ellipse((q[0] - r * rx * 1000 * mm, q[1] - r * rx * 1150 * mm, q[0] + r * rx * 1000 * mm, q[1] + r * rx * 1150 * mm), fill=(255, 255, 255, 250))
                eye.putalpha(Image.fromarray(np.minimum(np.asarray(eye)[..., 3], np.asarray(mask))))
                base = Image.alpha_composite(base, eye)
                L = E["lash"]
                layer(lambda d, im: stroke(d, top + [f(1.32, .40)], [1.4 * L, 2.6 * L, 3.2 * L, 3.2 * L, 3.0 * L, 2.4 * L, .4], col(spec["line"])))
                layer(lambda d, im: stroke(d, bot[1:], [.4, .9, 1.2, 1.5 * L], col(spec["line"], 215)))
                layer(lambda d, im: stroke(d, [f(-.65, 1.02), f(-.1, 1.26), f(.6, 1.20), f(1.0, .92)], [.3, .9, .9, .3], col(spec["line_soft"], 190)))
            else:
                L = E["lash"]
                layer(lambda d, im: stroke(d, [f(-1, -.12), f(-.4, -.44), f(.3, -.46), f(.95, -.14), f(1.25, .10)], [1.0, 2.2 * L, 2.4 * L, 2.2 * L, .4], col(spec["line"])))
            B = spec["brow"]
            layer(lambda d, im: stroke(d, [(sx * x, z) for x, z in B["pts"]], B["w"], col(B["color"])))
        M = spec["mouth"]
        layer(lambda d, im: stroke(d, M["pts"], M["w"], col(spec["line_mouth"])))
        if M.get("under"):
            layer(lambda d, im: stroke(d, M["under"], [.3, 1.0, .3], col(spec["line_soft"], 130)))
        for pts, w, c in spec.get("marks", ()):
            layer(lambda d, im: stroke(d, pts, w, col(*c)))
        # bleed colour under transparent texels so filtering stays clean
        a = np.asarray(base.resize((size, size), Image.LANCZOS)).copy()
        t = a[..., 3] < 3
        a[t, :3] = [int(x * 255) for x in spec["skin"]]
        sheet.paste(Image.fromarray(a, "RGBA"), (size * frame, 0))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sheet.resize((1024, 512), Image.LANCZOS).save(path)
    print("[face]", path)


def ear(head, sx, skin, W, z=.40):
    """Simple stylised ear shell."""
    from .meshkit import ellipsoid
    p = ellipsoid((0, 0, 0), (.0085, .017, .029), n=6, m=10, color=skin, W=W)
    p.paint(lambda v, c: P.mix(c, P.SKIN_SHADE, .55) if v[0] * sx > .004 and abs(v[2]) < .016 and abs(v[1]) < .009 else c)
    p.rotate((1, 0, 0), -12).rotate((0, 0, 1), -18 * sx)
    return p.move(head.at(96 * sx, z)).move(.002 * sx, .004, 0)
