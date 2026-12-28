"""Hand-rolled tileable detail textures, packed 4x3 for a Texture2DArray. 0.8 grey is neutral (shader multiplies by 1.25)."""
import math
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 512
rng = np.random.default_rng(11)


def noise(cell, seed, octaves=4, aniso=(1, 1)):
    """Tileable value-noise fbm in 0..1."""
    r = np.random.default_rng(seed)
    out, amp, tot = np.zeros((S, S)), 1.0, 0
    for o in range(octaves):
        nx, ny = max(1, int(cell * aniso[0] * 2 ** o)), max(1, int(cell * aniso[1] * 2 ** o))
        nx, ny = min(nx, S), min(ny, S)
        g = r.random((ny, nx))
        x, y = np.arange(S) / S * nx, np.arange(S) / S * ny
        xi, yi = x.astype(int), y.astype(int)
        fx, fy = x - xi, y - yi
        fx, fy = fx * fx * (3 - 2 * fx), (fy * fy * (3 - 2 * fy))[:, None]
        a, b = g[np.ix_(yi % ny, xi % nx)], g[np.ix_(yi % ny, (xi + 1) % nx)]
        c, d = g[np.ix_((yi + 1) % ny, xi % nx)], g[np.ix_((yi + 1) % ny, (xi + 1) % nx)]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        tot += amp
        amp *= .5
    return out / tot


def grey(a, tint=(1, 1, 1)):
    return np.clip(np.stack([a * t for t in tint], -1), 0, 1)


def post(a, n):
    """Soft posterise for a painted look."""
    q = np.round(a * n) / n
    return a * .35 + q * .65


def wrap_poly(d, pts, fill):
    for ox in (-S, 0, S):
        for oy in (-S, 0, S):
            d.polygon([(x + ox, y + oy) for x, y in pts], fill=fill)


def plain():
    return grey(.80 + .05 * (post(noise(3, 1), 6) - .5))


def limewash():
    a = .80 + .16 * (post(noise(3, 2), 5) - .5) + .10 * (noise(5, 3, 4, (4, 1)) - .5)
    im = grey(a)
    m = np.clip((noise(4, 5, 3) - .66) * 9, 0, 1)[..., None]    # worn patches show warm stone
    return im * (1 - m * .30) + np.array([.62, .54, .44]) * m * .30


def shingle():
    im = Image.new("RGB", (S, S), (70, 80, 78))
    d = ImageDraw.Draw(im)
    rows, cols = 8, 7
    h, w = S / rows, S / cols
    for r in range(rows, -1, -1):
        for c in range(cols + 1):
            x = (c + (.5 if r % 2 else 0)) * w
            y = r * h
            k = .74 + .16 * np.random.default_rng((r % rows) * 31 + (c % cols) * 7).random()
            warm = np.random.default_rng((r % rows) * 13 + (c % cols) * 5 + 3).random()
            base = np.array([k, k, k]) * (np.array([1.12, .93, .80]) if warm > .86 else np.array([.98, 1.0, 1.0]))
            # tongue-shaped plate, lighter lip, dark undercut
            pts = [(x - w * .49, y - h * .2), (x + w * .49, y - h * .2), (x + w * .49, y + h * .62), (x + w * .28, y + h * .93), (x, y + h * 1.03), (x - w * .28, y + h * .93), (x - w * .49, y + h * .62)]
            for ox in (-S, 0):
                sh = [(px + ox, py + 5) for px, py in pts]
                d.polygon(sh, fill=(78, 86, 86))
                d.polygon([(px + ox, py) for px, py in pts], fill=tuple(int(255 * min(1, v)) for v in base))
                d.line([(px + ox, py - 2) for px, py in pts[2:]], fill=tuple(int(255 * min(1, v * 1.14)) for v in base), width=4)
    a = np.asarray(im).astype(float) / 255
    # rows overlap downward: flip so plates hang toward -V (the eaves)
    return np.clip(a * (.92 + .22 * (noise(4, 8, 4, (3, 1))[..., None] - .3)), 0, 1)


def timber():
    g = noise(2, 9, 5, (14, 1))
    a = .78 + .26 * (post(g, 7) - .5)
    lines = np.clip((noise(1, 10, 3, (40, 2)) - .60) * 6, 0, 1)
    a -= lines * .16
    a[:, :5] *= .72
    a[:, 254:258] *= .78
    return grey(a, (1.02, 1.0, .97))


def stones(seed, n, gap, jit, base):
    """Voronoi rubble; tileable."""
    r = np.random.default_rng(seed)
    p = np.array([((i + .5 + r.uniform(-jit, jit)) / n, (j + .5 + r.uniform(-jit, jit)) / n) for i in range(n) for j in range(n)])
    y, x = np.mgrid[0:S, 0:S] / S
    d1, d2, idx = np.full((S, S), 9.0), np.full((S, S), 9.0), np.zeros((S, S), int)
    for k, (px, py) in enumerate(p):
        dx, dy = np.abs(x - px), np.abs(y - py)
        dx, dy = np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)
        d = np.sqrt(dx * dx + (dy * 1.25) ** 2)
        m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d))
        idx = np.where(m, k, idx)
        d1 = np.minimum(d1, d)
    e = (d2 - d1) * n
    tone = r.uniform(-.09, .09, len(p))[idx]
    hue = r.uniform(-.025, .025, len(p))[idx]
    a = base + tone + .10 * (post(noise(6, seed + 1), 5) - .5)
    edge = np.clip(e / gap, 0, 1)
    a = np.where(edge < 1, a * (.62 + .38 * edge ** 2), a)
    a += .06 * np.exp(-((e - gap * 1.7) / (gap * .5)) ** 2)
    return np.clip(np.stack([a + hue, a, a - hue], -1), 0, 1)


def brick():
    im = np.zeros((S, S, 3))
    rows, cols = 12, 6
    y, x = np.mgrid[0:S, 0:S]
    r = (y * rows) // S
    xx = (x + (r % 2) * S / cols / 2) % S
    c = (xx * cols / S).astype(int)
    fx, fy = (xx * cols / S) % 1, (y * rows / S) % 1
    tone = np.random.default_rng(5).uniform(-.12, .10, (rows, cols))[r, c]
    a = .80 + tone + .10 * (noise(8, 21) - .5)
    ed = np.minimum(np.minimum(fx, 1 - fx) * 2.0, np.minimum(fy, 1 - fy))
    a = np.where(ed < .085, .60, a)
    a = np.where((ed >= .085) & (ed < .15) & (fy < .3), a + .07, a)
    im[:] = np.stack([a * 1.02, a, a * .98], -1)
    return np.clip(im, 0, 1)


def metal():
    return grey(.80 + .13 * (post(noise(10, 31, 2), 6) - .5) + .07 * (noise(3, 32, 3) - .5))


def cloth():
    y, x = np.mgrid[0:S, 0:S] / S * 2 * np.pi
    a = .80 + .018 * np.sin(x * 34) * np.sign(np.sin(y * 17)) + .018 * np.sin(y * 34) + .10 * (noise(3, 41) - .5)
    return grey(a)


def leather():
    return grey(.79 + .13 * (post(noise(14, 51, 3), 6) - .5) + .10 * (noise(3, 52) - .5))


def hair():
    a = .80 + .17 * (post(noise(1, 61, 4, (18, 1)), 6) - .5)
    return grey(a)


def reed():
    a = .78 + .22 * (post(noise(1, 71, 4, (22, 1)), 6) - .5)
    return grey(a, (1.02, 1.0, .94))


LAYERS = [plain, limewash, shingle, timber, lambda: stones(81, 5, .16, .34, .80), brick, metal, cloth, leather, hair, reed, lambda: stones(91, 6, .20, .26, .79)]


def strand_tex(path):
    """Willow strand: alternating slim leaves on a hanging stem. 128x512 RGBA."""
    K = 4
    im = Image.new("RGBA", (128 * K, 512 * K), (120, 150, 80, 0))
    d = ImageDraw.Draw(im)
    r = np.random.default_rng(3)
    d.line([(64 * K, 0), (64 * K, 490 * K)], fill=(150, 150, 95, 255), width=4 * K)
    for i in range(34):
        y = 6 + i * 14.4
        s = 1 if i % 2 else -1
        ln = r.uniform(44, 60) * (1 - .35 * (i / 34) ** 2)
        a = r.uniform(.9, 1.25)
        c = r.uniform(.78, 1.0)
        x0, y0 = 64 * K, y * K
        x1, y1 = x0 + s * math.sin(a) * ln * K, y0 + math.cos(a) * ln * K + 14 * K
        dx, dy = (x1 - x0), (y1 - y0)
        L = math.hypot(dx, dy)
        nx, ny = -dy / L * 7.5 * K, dx / L * 7.5 * K
        m = (x0 + dx * .45, y0 + dy * .45)
        d.polygon([(x0, y0), (m[0] + nx, m[1] + ny), (x1, y1), (m[0] - nx, m[1] - ny)], fill=(int(205 * c), int(210 * c), int(200 * c), 255))
        d.polygon([(x0, y0), (m[0] + nx, m[1] + ny), (x1, y1)], fill=(int(232 * c), int(236 * c), int(222 * c), 255))
    im = im.resize((128, 512), Image.LANCZOS)
    a = np.asarray(im).copy()
    a[a[..., 3] < 8, :3] = (190, 196, 180)
    Image.fromarray(a, "RGBA").save(path)


def build(out):
    os.makedirs(out, exist_ok=True)
    A = np.zeros((S * 3, S * 4, 3))
    for i, f in enumerate(LAYERS):
        A[(i // 4) * S:(i // 4 + 1) * S, (i % 4) * S:(i % 4 + 1) * S] = f()
    Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8)).save(f"{out}/detail_array.png", optimize=True)
    strand_tex(f"{out}/willow_strand.png")
    # soft noise used by mist, water and cloud shaders
    n = np.stack([noise(4, 101), noise(8, 102), noise(16, 103)], -1)
    n = (n - n.min((0, 1))) / (n.max((0, 1)) - n.min((0, 1)))
    Image.fromarray((n[::2, ::2] * 255).astype(np.uint8)).save(f"{out}/noise_rgb.png", optimize=True)
    print("[textures] done")


if __name__ == "__main__":
    import sys
    build(sys.argv[1])
