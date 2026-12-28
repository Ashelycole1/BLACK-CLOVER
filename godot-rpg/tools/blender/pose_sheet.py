"""Contact sheet of animation frames: pose_sheet.py <character> [clip ...]"""
import importlib, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix
from lib import bl, meshkit
from characters import clips
import preview as V


def main(name, only):
    bl.reset()
    m = importlib.import_module("characters." + name)
    meshkit_bake = m.bake_ao
    m.bake_ao = lambda p, **k: p
    part = m.build("/tmp/_tex")
    m.bake_ao = meshkit_bake
    arm = bl.armature(name, m.SK)
    bl.mesh_object(name + "_mesh", part, skeleton=m.SK, arm=arm)
    wp = None
    if name == "maren":
        import characters.weapon as W
        wp = bl.mesh_object("hammer", W.build())
    s = bl.setup_preview((300, 330))
    C = clips.CLIPS[name]()
    f = []
    H = part.V[:, 2].max()
    for cn in only or C:
        L, fn, _ = C[cn]
        for i in range(8):
            t = L * i / (8 if C[cn][2] else 7)
            bl.apply_pose(arm, m.SK, fn(t))
            bpy.context.view_layer.update()
            if wp:
                pb = arm.pose.bones["RightHandSocket"]
                # weapon +Z runs along bone Y; weapon -Y (bell mouth) faces bone Z
                wp.matrix_world = pb.matrix @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
            f.append(f"{V.OUT}/{name}_p{len(f)}.png")
            bl.shot(f[-1], (0, 0, H * .52), 38, 8, 12, H * 1.55)
    bl.sheet(f, f"{V.OUT}/{name}_poses.jpg", 8)


main(sys.argv[1], sys.argv[2:])
