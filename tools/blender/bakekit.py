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


unit = lambda v: v / (np.linalg.norm(v) + 1e-9)
class Bag:
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def patch(s, f, nu, nv, col):
        u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); P = np.array([f(a, b) for a, b in zip(u.ravel(), v.ravel())]); C = np.array([col(a, b) for a, b in zip(u.ravel(), v.ravel())]); s.V.append(P); s.C.append(C); s.F.append(np.array([(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]) + s.n); s.n += len(P)
    def tube(s, P, r0, r1, c, k=6):
        P = np.array(P); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); X = np.cross(T, [.3, .2, 1.0]); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(X, T); r = np.linspace(r0, r1, n)[:, None]; V = np.stack([P + (X * math.cos(a) + Y * math.sin(a)) * r for a in np.arange(k) / k * math.tau], 1).reshape(-1, 3)
        s.V.append(V); s.C.append(np.tile(c, (len(V), 1))); s.F.append(np.array([(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(n - 1) for i in range(k)]) + s.n); s.n += len(V)
    def build(s, name): return mesh(name, np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.C))
def leaflet(B, p, d, n, ln, wd, col):
    y = unit(d); z = unit(n - y * (n @ y)); x = np.cross(y, z); w = lambda v: math.sin(math.pi * v ** .82) ** .85 * (1 - .25 * v)
    B.patch(lambda u, v: p + x * (u - .5) * wd * w(min(1, max(0, v))) + y * v * ln + z * (abs(u - .5) * wd * .45 * w(v) - .35 * v * v * ln * .5 + .02 * ln * math.sin(v * 9 + u * 5)), 5, 9, lambda u, v: col * ((1.42 if abs(u - .5) < .08 else 1.0) * (.86 + .2 * v)))

def take(fn, w, h, WW, HH, over=2):
    """Photograph what fn(bag) puts in a w x h metre frame hung from the middle of its top edge: colour with its own shadows, cut-out, facing."""
    import cv2, scipy.ndimage as ndi
    reset(); B = Bag(); fn(B); B.build('m'); camera(0, -h / 2, w, h); un = lambda q: q[..., :3] / np.maximum(q[..., 3:], 1e-3)
    c = shoot('/tmp/w_c.png', WW * over, HH * over, mat_attr('Col'), 20, transparent=True); n = shoot('/tmp/w_n.png', WW * over, HH * over, mat_normal(), 16, transparent=True); a = shoot('/tmp/w_a.png', WW * over, HH * over, mat_white(), 40, bg=(1, 1, 1))[..., 0]
    rgb = un(c) * (.20 + .90 * np.clip(a, 0, 1) ** 1.4)[..., None]; i = ndi.distance_transform_edt(c[..., 3] < .4, return_distances=False, return_indices=True); rgb, nn = rgb[i[0], i[1]], un(n)[i[0], i[1]]; dn = lambda q: cv2.resize(q, (WW, HH), interpolation=cv2.INTER_AREA)
    al = dn(c[..., 3]); al[:, :1] = al[:, -1:] = 0; print('cover', round(float((al > .5).mean()), 3), flush=True); return dn(rgb), al, dn(nn)
def save_atlas(name, W, H, parts):
    """parts: [(x, y, (rgb, alpha, normal))]. Writes assets/tex/<name>.webp and <name>_n.webp."""
    from PIL import Image
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'tex'); img = np.zeros((H, W, 4), np.float32); nor = np.zeros((H, W, 3), np.float32); nor[:] = (.5, .5, 1); u8 = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)
    for x, y, (c, a, n) in parts: h, w = a.shape; img[y:y + h, x:x + w, :3] = c; img[y:y + h, x:x + w, 3] = a; nor[y:y + h, x:x + w] = n
    Image.fromarray(np.dstack([u8(srgb(img[..., :3])), u8(img[..., 3])])).save(os.path.join(out, name + '.webp'), quality=86, alpha_quality=90, method=6, exact=True); Image.fromarray(u8(nor)).save(os.path.join(out, name + '_n.webp'), quality=84, method=6)
    print(*(f"{f}.webp {os.path.getsize(os.path.join(out, f + '.webp')) // 1024} KB" for f in (name, name + '_n')))
