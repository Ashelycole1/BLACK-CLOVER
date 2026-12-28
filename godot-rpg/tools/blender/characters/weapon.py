"""Maren's bell-hammer. Origin at the right-hand grip, +Z toward the head (socket Y in-engine)."""
import math
import numpy as np
from lib import palette as P
from lib.meshkit import *

ASH = P.hx("6B4A35")


def build(_tex=None):
    ps = []
    # haft: slight swell, leather wraps, bronze pommel
    ps.append(tube([(0, 0, -.60), (0, 0, -.30), (0, 0, .10), (0, 0, .50), (0, 0, .86)], [.0165, .0150, .0160, .0150, .0175], m=8, n=7, ref=(0, 1, 0), color=ASH, layer=P.L_TIMBER, uvs=(4, 1.5)))
    for a, b in ((-.46, -.30), (-.08, .10)):
        ps.append(tube([(0, 0, a), (0, 0, b)], .0190, m=8, ref=(0, 1, 0), color=P.LEATHER_DARK, layer=P.L_LEATHER, uvs=(6, 6)))
    ps.append(revolve([(.0005, -.650), (.012, -.648), (.022, -.630), (.020, -.606), (.0265, -.600), (.0265, -.588), (.017, -.580)], 10, color=P.BRONZE, layer=P.L_METAL))
    for z in (.50, .54):
        ps.append(revolve([(.016, z - .008), (.022, z - .005), (.022, z + .005), (.016, z + .008)], 10, color=P.BRONZE, layer=P.L_METAL))
    # head: a bell lying on its side, mouth forward (-Y); stepped striking block behind
    prof = [(.071, .0), (.090, -.004), (.094, .006), (.082, .030), (.068, .065), (.0605, .110), (.0585, .150), (.052, .172), (.043, .180)]
    bell = revolve(prof, 20, color=P.BRONZE, layer=P.L_METAL, uvs=(4, 4))
    inner = revolve([(.0005, .150), (.040, .148), (.047, .10), (.056, .055), (.071, .0)], 20, color=P.BRONZE_DARK, layer=P.L_METAL)
    fix_out(inner, (0, 0, .08)).flip()
    glow = revolve([(.0645, .083), (.0675, .086), (.0670, .096), (.0635, .099)], 20, color=P.AMBER, layer=P.L_GLOW)
    glow2 = revolve([(.0865, .0215), (.0895, .0225), (.0875, .0275), (.0845, .0290)], 20, color=P.AMBER, layer=P.L_GLOW)
    clap = [ellipsoid((0, 0, .026), (.022, .022, .026), 6, 10, color=P.SOOT, layer=P.L_METAL), tube([(0, 0, .04), (0, 0, .14)], .006, m=5, ref=(0, 1, 0), color=P.SOOT)]
    block = [revolve([(.044, .178), (.056, .184), (.056, .200), (.046, .208), (.046, .226), (.064, .236), (.066, .290), (.058, .300), (.0005, .301)], 8, color=P.BRONZE_DARK, layer=P.L_METAL, smooth=False)]
    block.append(revolve([(.0665, .252), (.0690, .255), (.0690, .270), (.0665, .273)], 8, color=P.VERDIGRIS, layer=P.L_METAL, smooth=False))
    hd = merge([bell, inner, glow, glow2] + clap + block)
    hd.move(0, 0, -.150).rotate((1, 0, 0), 90)   # +Z (peen side) -> -Y ... mouth ends up at +Y
    hd.move(0, 0, .80)
    ps.append(hd)
    # yoke straps holding the bell to the haft
    ps.append(box(.040, .075, .150, .008, P.BRONZE_DARK, P.L_METAL).move(0, -.004, .80))
    for sx in (-1, 1):
        ps.append(box(.012, .040, .190, .004, P.VERDIGRIS_DARK, P.L_METAL).move(.062 * sx, -.004, .79))
    ps.append(revolve([(.020, .895), (.026, .900), (.022, .925), (.010, .940), (.0005, .944)], 10, color=P.BRONZE, layer=P.L_METAL))
    return bake_ao(merge(ps), rays=16, dist=.12, strength=.8)
