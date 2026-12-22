"""bakekit.py: render modelled foliage and turf into texture maps (Blender as a module, Cycles).

A thing is built once as plain meshes with a colour on every vertex, then photographed straight down several times over with a different
material each time: its own colour with no light on it, the way it faces, how much open sky it sees, and anything else worth keeping.
"""
import bpy, math, os
import numpy as np


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.threads_mode = 'AUTO'
    sc.world = bpy.data.worlds.new('w'); return sc


def mesh(name, V, F, C, A=None, smooth=True):
    """V (n,3), F (m,3 or 4) int, C (n,3) linear colour, A (n,3) anything else."""
    V = np.asarray(V, np.float32); F = np.asarray(F, np.int32); k = F.shape[1]; me = bpy.data.meshes.new(name)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(F), k, np.int32))
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    me.update()
    for nm, Q in (('Col', C), ('Aux', A)):
        if Q is None: continue
        at = me.attributes.new(nm, 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([np.asarray(Q, np.float32), np.ones((len(V), 1), np.float32)], 1).ravel())
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob


def _mat(name):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    m.node_tree.nodes.clear(); return m, m.node_tree.nodes, m.node_tree.links


def mat_attr(attr, name=None):
    m, N, L = _mat(name or 'attr_' + attr); a = N.new('ShaderNodeAttribute'); a.attribute_name = attr; e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial')
    L.new(a.outputs['Color'], e.inputs['Color']); L.new(e.outputs[0], o.inputs[0]); return m


def mat_normal(flip=True):
    """World normal, turned to face the camera (which looks down -Z), as a colour."""
    m, N, L = _mat('normal'); g = N.new('ShaderNodeNewGeometry'); v = g.outputs['Normal']
    if flip:
        s = N.new('ShaderNodeSeparateXYZ'); L.new(v, s.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'SIGN'; L.new(s.outputs['Z'], q.inputs[0])
        k = N.new('ShaderNodeVectorMath'); k.operation = 'SCALE'; L.new(v, k.inputs[0]); L.new(q.outputs[0], k.inputs['Scale']); v = k.outputs[0]
    a = N.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; L.new(v, a.inputs[0]); a.inputs[1].default_value = (0.5, 0.5, 0.5); a.inputs[2].default_value = (0.5, 0.5, 0.5)
    e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); L.new(a.outputs[0], e.inputs['Color']); L.new(e.outputs[0], o.inputs[0]); return m


def mat_white():
    m, N, L = _mat('white'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (1, 1, 1, 1); o = N.new('ShaderNodeOutputMaterial'); L.new(d.outputs[0], o.inputs[0]); return m


def mat_height(z0, z1):
    m, N, L = _mat('height'); g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); r = N.new('ShaderNodeMapRange')
    L.new(s.outputs['Z'], r.inputs['Value']); r.inputs['From Min'].default_value = z0; r.inputs['From Max'].default_value = z1; e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial')
    L.new(r.outputs[0], e.inputs['Color']); L.new(e.outputs[0], o.inputs[0]); return m


def world(v):
    w = bpy.context.scene.world
    try: w.use_nodes = True
    except Exception: pass
    N = w.node_tree.nodes; N.clear(); b = N.new('ShaderNodeBackground'); o = N.new('ShaderNodeOutputWorld'); b.inputs['Color'].default_value = (*v, 1); w.node_tree.links.new(b.outputs[0], o.inputs[0])


def camera(cx, cy, w, h, z=10.0):
    """Orthographic, straight down on the rectangle w x h about (cx, cy); up the picture is +Y."""
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.clip_end = 100; ob = bpy.data.objects.new('c', c); ob.location = (cx, cy, z); bpy.context.scene.collection.objects.link(ob); bpy.context.scene.camera = ob; return ob


def shoot(path, W, H, mat, samples, bg=(0, 0, 0), transparent=False, raw=True, deep=True):
    """One pass: every mesh wearing mat. Returns float RGBA, top row first (as stored: 'raw' means linear values, no display curve)."""
    sc = bpy.context.scene
    for ob in sc.objects:
        if ob.type == 'MESH': ob.data.materials.clear(); ob.data.materials.append(mat)
    world(bg); sc.cycles.samples = samples; sc.cycles.max_bounces = 1; sc.cycles.diffuse_bounces = 0; sc.cycles.transparent_max_bounces = 8; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.2
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.render.film_transparent = transparent
    sc.view_settings.view_transform = 'Raw' if raw else 'Standard'; sc.display_settings.display_device = 'sRGB'
    im = sc.render.image_settings; im.file_format = 'PNG'; im.color_mode = 'RGBA'; im.color_depth = '16'; im.compression = 10; sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    import cv2
    a = cv2.imread(path, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535.0; return np.concatenate([a[..., 2::-1], a[..., 3:4] if a.shape[2] == 4 else np.ones_like(a[..., :1])], -1)


def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)
