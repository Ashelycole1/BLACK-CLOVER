"""Synthesise every sound in the game with numpy. No samples are used. Usage: make_sfx.py <out dir>"""
import os
import sys
import wave
import numpy as np

SR = 22050
rng = np.random.default_rng(3)


def t(s):
    return np.arange(int(SR * s)) / SR


def noise(n):
    return rng.uniform(-1, 1, n)


def band(x, lo, hi):
    f = np.fft.rfft(x)
    w = np.fft.rfftfreq(len(x), 1 / SR)
    k = 1 / (1 + (w / hi) ** 6) * (1 - 1 / (1 + (w / max(lo, 1)) ** 6))
    return np.fft.irfft(f * k, len(x))


def bell(f, s, bright=1.0, decay=1.0):
    """Minor-third church-bell partials: hum, prime, tierce, quint, nominal and up."""
    x = t(s)
    out = np.zeros_like(x)
    for r, a, d in ((.5, .55, 1.0), (1, .8, .8), (1.2, .7, .55), (1.5, .35, .45), (2, .9, .40), (2.52, .30, .22), (3.01, .28, .18), (4.1, .20, .11), (5.4, .13, .07), (6.8, .08, .05)):
        for det in (-.0011, .0011):
            out += a * (bright if r > 1.6 else 1) * np.sin(2 * np.pi * f * r * (1 + det) * x + rng.uniform(0, 6)) * np.exp(-x / (s * .42 * d * decay)) * .5
    n = int(SR * .02)
    out[:n] += band(noise(n), 800, 7000) * np.linspace(1, 0, n) * .7
    return out


def env(x, a, d):
    k = np.minimum(1, t(len(x) / SR) / max(a, 1e-4)) * np.exp(-t(len(x) / SR) / d)
    return x * k


def loop(x, fade=1.2):
    n = int(SR * fade)
    k = np.sqrt(np.linspace(0, 1, n))
    y = x[:-n].copy()
    y[:n] = y[:n] * k + x[-n:] * k[::-1]
    return y


def amb():
    s = 14.0
    n = int(SR * s)
    x = t(s)
    water = band(noise(n), 150, 900) * (.35 + .25 * np.sin(2 * np.pi * x / 4.7) + .15 * np.sin(2 * np.pi * x / 2.9 + 1))
    wind = band(noise(n), 60, 380) * (.6 + .4 * np.sin(2 * np.pi * x / 7.0 + 2))
    out = water * .55 + wind * 1.2
    for at, f in ((1.7, 932), (4.4, 1244), (5.1, 1108), (8.8, 830), (10.9, 1108)):   # chime-lines
        b = bell(f, 2.2, .4, .7) * .045
        i = int(at * SR)
        m = min(len(b), n - i)
        out[i:i + m] += b[:m]
    return loop(out)


S = {
    "toll_great": lambda: bell(98, 8.0, .9, 1.25),
    "toll_small": lambda: bell(392, 2.4) + np.pad(bell(196, 2.0) * .5, (0, int(SR * 2.4) - int(SR * 2.0))),
    "clang": lambda: bell(523, .55, 1.5, .55) * .8 + env(band(noise(int(SR * .55)), 200, 2600), .001, .05) * 1.4,
    "swing": lambda: env(band(noise(int(SR * .34)), 250, 1500), .09, .09) * 2.2,
    "dash": lambda: env(band(noise(int(SR * .30)), 400, 3200), .03, .08) * 1.4,
    "evade": lambda: env(bell(1568, .5, .5, .6), .01, .2),
    "step": lambda: env(band(noise(int(SR * .12)), 90, 900), .002, .028) * 1.6,
    "hurt": lambda: env(band(noise(int(SR * .28)), 70, 700), .001, .07) * 1.8 + env(np.sin(2 * np.pi * (180 - 260 * t(.28)) * t(.28)), .002, .09),
    "pickup": lambda: bell(1046, 1.1, .7, .6) * .6 + np.pad(bell(1568, .9, .7, .6), (int(SR * .1), int(SR * 1.1) - int(SR * .1) - int(SR * .9))) * .6,
    "quest": lambda: bell(784, 1.0, .5, .6) * .5 + np.pad(bell(1175, .8, .5, .6), (int(SR * .16), int(SR * 1.0) - int(SR * .16) - int(SR * .8))) * .5,
    "page": lambda: env(band(noise(int(SR * .10)), 1500, 6000), .01, .025),
    # Hushlings sound like something being taken away: reversed, airy, pitch falling
    "hush_alert": lambda: env(band(noise(int(SR * .8)), 300, 1400), .3, .25)[::-1] * 1.6,
    "hush_windup": lambda: (env(band(noise(int(SR * .75)), 200, 1100), .001, .22)[::-1] * 1.8 + env(bell(233, .75, .3), .001, .3)[::-1] * .4),
    "hush_strike": lambda: env(band(noise(int(SR * .4)), 60, 900), .002, .08) * 2.4,
    "hush_death": lambda: env(band(noise(int(SR * 1.4)), 300, 3000), .05, .5) * 1.1 + bell(311, 1.4, .3) * .35,
    "amb_lake": amb,
}


def main(out):
    os.makedirs(out, exist_ok=True)
    for name, fn in S.items():
        x = fn()
        x = x / max(1e-6, np.abs(x).max()) * (.42 if name == "amb_lake" else .85)
        if name != "amb_lake":
            n = min(len(x), int(SR * .01))
            x[-n:] *= np.linspace(1, 0, n)
        with wave.open(f"{out}/{name}.wav", "wb") as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes((x * 32767).astype("<i2").tobytes())
    print("[audio]", len(S), "files")


main(sys.argv[1])
