"""Quick looks while modelling: preview.py <character> [pose|clip ...]. Writes .blender_out/<name>.jpg"""
import importlib
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
from lib import bl  # noqa: E402
OUT = os.path.join(HERE, "..", "..", ".blender_out")
TEX = os.path.join(HERE, "..", "..", "assets", "characters", "textures")


def main(name):
    bl.reset()
    m = importlib.import_module("characters." + name)
    part = m.build(TEX)
    print(name, "tris", part.tris(), "verts", len(part.V))
    ob = bl.mesh_object(name, part)
    face_material(ob, os.path.join(TEX, name + "_face.png"))
    H = part.V[:, 2].max()
    s = bl.setup_preview((480, 760), "CYCLES")
    s.cycles.samples = 14
    s.cycles.use_denoising = False
    light(s)
    f = []
    for i, (az, el) in enumerate(((0, 4), (35, 6), (90, 4), (180, 6))):
        f.append(f"{OUT}/{name}_t{i}.png")
        bl.shot(f[-1], (0, 0, H * .5), az, el, 12, H * 1.12)
    bl.sheet(f, f"{OUT}/{name}_body.jpg", 4)
    s.render.resolution_x, s.render.resolution_y = 560, 560
    f = []
    hz = m.HEAD_O[2] + m.HEAD_H * .42
    for i, (az, el) in enumerate(((0, 0), (32, 4), (90, 2), (205, 12))):
        f.append(f"{OUT}/{name}_h{i}.png")
        bl.shot(f[-1], (0, float(m.HEAD_O[1]), hz), az, el, 12, m.HEAD_H * 1.9)
    bl.sheet(f, f"{OUT}/{name}_head.jpg", 4)


def light(s):
    import math
    for e, r, c in ((3.2, (50, 0, 35), (1, .95, .86)), (1.0, (60, 0, -120), (.7, .85, 1))):
        l = bpy.data.lights.new("sun", "SUN")
        l.energy, l.color, l.angle = e, c, .02
        o = bpy.data.objects.new("sun", l)
        o.rotation_euler = [math.radians(a) for a in r]
        bpy.context.collection.objects.link(o)
    w = s.world or bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (.55, .66, .72, 1)
    bg.inputs[1].default_value = .75


def face_material(ob, png):
    """Preview-only: lay the painted face over the vertex colour where Aux.x says L_FACE."""
    if not os.path.exists(png):
        return
    m = ob.data.materials[0]
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    base = b.inputs["Base Color"].links[0].from_socket
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.5, 1, 1)
    tx = N.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(os.path.abspath(png)); tx.extension = "EXTEND"
    ax = N.new("ShaderNodeUVMap"); ax.uv_map = "Aux"
    sp = N.new("ShaderNodeSeparateXYZ")
    gt = N.new("ShaderNodeMath"); gt.operation = "COMPARE"; gt.inputs[1].default_value = 14; gt.inputs[2].default_value = .4
    mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"
    L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], tx.inputs[0]); L.new(ax.outputs[0], sp.inputs[0]); L.new(sp.outputs[0], gt.inputs[0])
    L.new(gt.outputs[0], mu.inputs[0]); L.new(tx.outputs[1], mu.inputs[1]); L.new(mu.outputs[0], mx.inputs[0])
    A = [i for i in mx.inputs if i.type == "RGBA"]
    L.new(base, A[0]); L.new(tx.outputs[0], A[1])
    L.new([o for o in mx.outputs if o.type == "RGBA"][0], b.inputs["Base Color"])


if __name__ == "__main__":
    main(sys.argv[1])
