"""Bridge from Parts/Skeletons to Blender objects, GLB export and preview renders."""
import math
import os
import bpy
import numpy as np
from mathutils import Matrix, Quaternion
from . import rig as R

FPS = 30
MAT_DEFAULT = "Toon"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS


def material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if m.get("built"):
        return m
    m["built"] = 1
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = .85
    a = nt.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "Col"
    g = nt.nodes.new("ShaderNodeGamma")   # stored as sRGB numbers -> linearise for preview
    g.inputs[1].default_value = 2.2
    nt.links.new(a.outputs[0], g.inputs[0])
    nt.links.new(g.outputs[0], b.inputs["Base Color"])
    return m


def mesh_object(name, part, mat=MAT_DEFAULT, skeleton=None, arm=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in part.V], [], part.F)
    li = np.zeros(len(me.loops), int)
    me.loops.foreach_get("vertex_index", li)
    uv = me.uv_layers.new(name="UVMap")
    q = part.UV[li].copy()
    uv.data.foreach_set("uv", q.astype(np.float32).ravel())
    uv2 = me.uv_layers.new(name="Aux")   # x = detail layer, y = ambient occlusion
    # glTF flips V: store 1-ao so the engine reads ao
    q = np.stack([part.L[li], 1 - part.AO[li]], 1)
    uv2.data.foreach_set("uv", q.astype(np.float32).ravel())
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    col.data.foreach_set("color", part.C.astype(np.float32).ravel())
    me.color_attributes.active_color = col
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    N = part.normals()
    me.materials.append(material(mat))
    me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if skeleton is not None:
        groups = {}
        for i, w in enumerate(part.W):
            it = sorted(((k, v) for k, v in w.items() if v > .01), key=lambda t: -t[1])[:4]
            s = sum(v for _, v in it) or 1
            for k, v in it:
                groups.setdefault(k, []).append((i, v / s))
        for k, lst in groups.items():
            assert k in skeleton.head, f"{name}: weight for unknown bone {k}"
            vg = ob.vertex_groups.new(name=k)
            for i, v in lst:
                vg.add([i], v, "REPLACE")
        missing = [i for i, w in enumerate(part.W) if not w]
        assert not missing, f"{name}: {len(missing)} unweighted vertices"
        ob.parent = arm
        md = ob.modifiers.new("Armature", "ARMATURE")
        md.object = arm
    return ob


def armature(name, sk):
    ad = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, ad)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for b in sk.order:
        e = ad.edit_bones.new(b)
        e.head, e.tail = tuple(sk.head[b]), tuple(sk.tail[b])
        if sk.parent[b]:
            e.parent = ad.edit_bones[sk.parent[b]]
        if b.endswith("HandSocket"):   # socket: Y = along the haft, Z = finger direction
            from mathutils import Vector
            e.align_roll(Vector(tuple(getattr(sk, b[:-10].lower() + "_hand")["h"])))
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in ob.pose.bones:
        pb.rotation_mode = "QUATERNION"
    return ob


def _basis(ob, sk, sol):
    """World pose -> pose-bone basis for every bone."""
    rest = {b: np.array(ob.data.bones[b].matrix_local) for b in sk.order}
    out, P = {}, {}
    for b in sk.order:
        D, X = sol[b]
        M = np.eye(4)
        M[:3, :3] = D @ rest[b][:3, :3]
        M[:3, 3] = X
        P[b] = M
        q = sk.parent[b]
        if q:
            local = np.linalg.inv(rest[q]) @ rest[b]
            B = np.linalg.inv(local) @ np.linalg.inv(P[q]) @ M
        else:
            B = np.linalg.inv(rest[b]) @ M
        out[b] = B
    return out


def apply_pose(ob, sk, pose):
    for b, B in _basis(ob, sk, R.solve(sk, pose)).items():
        ob.pose.bones[b].matrix_basis = Matrix(B.tolist())


def bake_clip(ob, sk, name, length, fn):
    from bpy_extras import anim_utils
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    ad = ob.animation_data or ob.animation_data_create()
    ad.action = act
    slot = act.slots.new("OBJECT", ob.name)
    ad.action_slot = slot
    bag = anim_utils.action_ensure_channelbag_for_slot(act, slot)
    n = max(2, int(round(length * FPS)) + 1)
    data = {b: np.zeros((n, 4)) for b in sk.order}
    loc = np.zeros((n, 3))
    for i in range(n):
        for b, B in _basis(ob, sk, R.solve(sk, fn(i / (n - 1) * length))).items():
            q = np.array(Matrix(B[:3, :3].tolist()).to_quaternion())
            if i and np.dot(q, data[b][i - 1]) < 0:
                q = -q
            data[b][i] = q
            if b == "Hips":
                loc[i] = B[:3, 3]
    fr = np.arange(n, dtype=float)

    def curve(path, idx, vals, group):
        fc = bag.fcurves.new(path, index=idx, group_name=group)
        fc.keyframe_points.add(n)
        fc.keyframe_points.foreach_set("co", np.stack([fr, vals], 1).ravel())
        fc.keyframe_points.foreach_set("interpolation", np.ones(n, int))
        fc.update()
    for b in sk.order:
        for k in range(4):
            curve(f'pose.bones["{b}"].rotation_quaternion', k, data[b][:, k], b)
    for k in range(3):
        curve('pose.bones["Hips"].location', k, loc[:, k], "Hips")
    act.use_frame_range = True
    act.frame_start, act.frame_end = 0, n - 1
    return act


def export(path, objects, anims=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
        if o.type == "ARMATURE":
            for pb in o.pose.bones:
                pb.matrix_basis = Matrix.Identity(4)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_materials="EXPORT",
        export_animations=anims, export_animation_mode="ACTIONS", export_force_sampling=False,
        export_optimize_animation_size=True, export_skins=anims, export_def_bones=False,
        export_rest_position_armature=True, export_morph=False)
    print(f"[export] {os.path.basename(path)} {os.path.getsize(path) / 1024:.0f} KB")


# --- previews ---
def _look(cam, target, az, el, dist, ortho):
    a, e = math.radians(az), math.radians(el)
    d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)])
    cam.location = tuple(np.asarray(target, float) + d * dist)
    from mathutils import Vector
    cam.rotation_euler = Vector(tuple(-d)).to_track_quat("-Z", "Y").to_euler()
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = ortho
    cam.data.clip_end = 500


def setup_preview(res=(420, 560), engine="BLENDER_WORKBENCH"):
    s = bpy.context.scene
    if not s.camera:
        c = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
        bpy.context.collection.objects.link(c)
        s.camera = c
    s.render.resolution_x, s.render.resolution_y = res
    s.render.engine = engine
    s.view_settings.view_transform = "Standard"
    w = s.world or bpy.data.worlds.new("w")
    s.world = w
    if engine == "BLENDER_WORKBENCH":
        sh = s.display.shading
        sh.light = "STUDIO"
        sh.color_type = "VERTEX"
        sh.show_cavity = True
        sh.show_object_outline = True
        sh.background_type = "VIEWPORT"
        sh.background_color = (.62, .68, .70)
        s.display.render_aa = "8"
    return s


def shot(path, target, az, el=8, dist=12, ortho=2.0):
    s = bpy.context.scene
    _look(s.camera, target, az, el, dist, ortho)
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


def sheet(paths, out, cols):
    from PIL import Image
    ims = [Image.open(p).convert("RGB") for p in paths]
    w, h = ims[0].size
    rows = (len(ims) + cols - 1) // cols
    S = Image.new("RGB", (w * cols, h * rows), (60, 60, 60))
    for i, im in enumerate(ims):
        S.paste(im, ((i % cols) * w, (i // cols) * h))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    S.save(out, quality=90)
    for p in paths:
        os.remove(p)
    print("[preview]", out)
