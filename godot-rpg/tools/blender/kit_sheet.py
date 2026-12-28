"""Preview render of kit pieces: kit_sheet.py buildings|props"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
from lib import bl
import preview as V
from kits import buildings, props


def main(which):
    K = buildings.KIT if which == "buildings" else {**props.KIT, **props.FOLIAGE}
    f = []
    for name, fn in K.items():
        bl.reset()
        p = fn()
        print(f"{name:18s} tris {p.tris()}")
        bl.mesh_object(name, p)
        s = bl.setup_preview((420, 420))
        s.display.shading.show_shadows = True
        lo, hi = p.V.min(0), p.V.max(0)
        lo[2] = max(lo[2], -.6)
        size = max(hi[2] - lo[2], (hi - lo)[:2].max()) * 1.18
        f.append(f"{V.OUT}/k_{which}_{name}.png")
        bl.shot(f[-1], (lo + hi) / 2, 28, 14, 60, size)
    bl.sheet(f, f"{V.OUT}/kit_{which}.jpg", 5)


main(sys.argv[1])
