#!/usr/bin/env python3
"""Topiary: the clipped shapes on the lawns, cut in Blender.

    python3 tools/blender/build_topiary.py        (bpy as a module)

Writes assets/models/topiary.json (glTF): cone, spiral, tiers, cube-and-ball, dome, column and peacock, each one metre in radius or as noted and
about its real proportions, fused where it is made of parts and very slightly uneven, the way shears leave it. The garden lays its own
rendered yew over them (from three sides, so nothing stretches). A little darkness is kept in the vertex colours where one mass meets another.
"""
import bpy, bmesh, math, os, sys, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
def obj(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update(); ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob); return ob
def lathe(name, prof, segs=72, mod=None):
    n = len(prof); V = [(0, 0, prof[0][1])]; F = []
    for r, z in prof:
        for i in range(segs): a = i / segs * TAU; q = r * (mod(a, z) if mod else 1); V.append((math.cos(a) * q, math.sin(a) * q, z))
    V.append((0, 0, prof[-1][1])); top = len(V) - 1
    for j in range(n - 1):
        for i in range(segs): a, b = 1 + j * segs + i, 1 + j * segs + (i + 1) % segs; F.append((a, b, b + segs, a + segs))
    F += [(0, 1 + (i + 1) % segs, 1 + i) for i in range(segs)] + [(top, 1 + (n - 1) * segs + i, 1 + (n - 1) * segs + (i + 1) % segs) for i in range(segs)]; return obj(name, V, F)
def ball(name, c, r, sc=(1, 1, 1), rot=(0, 0, 0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=c, scale=sc, rotation=rot); o = bpy.context.object; o.name = name; return o
def act(o):
    for q in scene.objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def fuse(parts, name, vox, ease=2, tris=5200, amp=0.012, seed=0):
    for q in scene.objects: q.select_set(q in parts)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join() if len(parts) > 1 else None; o = parts[0]; act(o)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; bpy.ops.object.modifier_apply(modifier='r'); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = ease; bpy.ops.object.modifier_apply(modifier='s')
    me = o.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); nr = np.empty(n * 3, np.float32); me.vertices.foreach_get('normal', nr); nr = nr.reshape(-1, 3); s = Vector((seed * 3.7, seed, 0))
    d = np.array([amp * noise.noise(Vector(c) * 2.6 + s) + amp * .6 * noise.noise(Vector(c) * 7.0 + s) for c in co]); co += nr * d[:, None]; co[:, 2] = np.maximum(co[:, 2], -0.02); me.vertices.foreach_set('co', co.ravel()); me.update()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / max(1, sum(len(p.vertices) - 2 for p in me.polygons))); bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    o.name = o.data.name = name; return o
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
def cone_r(t): return (0.90 + 0.10 * S(0, .06, t)) * (1 - t) ** 0.94 * 1.0 + 0.035 * S(1.0, .9, t) if t < 1 else 0.0
made = []
# cone: radius .62 at the foot, 2.4 tall
made.append(fuse([lathe('c', [(max(.012, .62 * cone_r(t)), 2.4 * t) for t in np.linspace(0, 1, 40)])], 'cone', .035, 1, 3000, .010, 1))
# spiral: the same cone with a groove wound up it three and a half times, on a short clear foot
def spiral():
    n, seg = 200, 96; V, F = [], []
    for j in range(n):
        t = j / (n - 1); z = 2.55 * t
        for i in range(seg): a = i / seg * TAU; u = (t * 4.2 - a / TAU) % 1.0; lobe = max(0.0, math.sin(math.pi * u)) ** 0.55; r = .60 * (1 - t) ** .86 * (.30 + .70 * lobe) + .02; V.append((math.cos(a) * r, math.sin(a) * r, z))
    for j in range(n - 1):
        for i in range(seg): a, b = j * seg + i, j * seg + (i + 1) % seg; F.append((a, b, b + seg, a + seg))
    F += [tuple(range(seg))[::-1], tuple((n - 1) * seg + i for i in range(seg))]; return obj('s', V, F)
made.append(fuse([spiral()], 'spiral', .026, 1, 6400, .006, 2))
# tiers: three rounds on a stem, each a flattened drum with soft shoulders, a ball on top
def drum(r, z0, z1, k=.42): h = z1 - z0; return lathe('d', [(r * (1 - (1 - math.sin(math.pi * u)) * 0 - abs(2 * u - 1) ** 4.5 * (1 - k)), z0 + h * u) for u in np.linspace(0, 1, 22)])
made.append(fuse([drum(.80, 0, .72, .82), drum(.58, 1.02, 1.56), drum(.40, 1.80, 2.20), ball('b', (0, 0, 2.62), .25), lathe('st', [(.13, .3), (.10, 2.6)], 20)], 'tiers', .032, 2, 6000, .012, 3))
# a cube with a ball on it
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .52)); cu = bpy.context.object; cu.scale = (1.16, 1.16, 1.04); act(cu); bpy.ops.object.transform_apply(scale=True); m = cu.modifiers.new('b', 'BEVEL'); m.width = .05; m.segments = 4; bpy.ops.object.modifier_apply(modifier='b')
made.append(fuse([cu, lathe('st', [(.12, .9), (.10, 1.3)], 20), ball('b', (0, 0, 1.55), .40)], 'cubeball', .034, 1, 5200, .008, 4))
made.append(fuse([lathe('d', [(.98 * math.cos(math.pi / 2 * t) ** .72 + .001, 1.0 * math.sin(math.pi / 2 * t)) for t in np.linspace(0, 1, 34)])], 'dome', .034, 1, 3000, .014, 5))
# column: an Irish yew kept narrow, a rounded head
made.append(fuse([lathe('k', [(max(.01, .5 * (.80 + .20 * math.sin(math.pi * min(1, t * 1.15))) * (1 - max(0, (t - .72) / .28) ** 2.4)), 3.0 * t) for t in np.linspace(0, 1, 44)], mod=lambda a, z: 1 + .035 * math.sin(a * 5 + z * 1.3))], 'column', .036, 1, 3600, .014, 6))
# a peacock on a clipped drum, his tail down behind him
def peacock():
    P = [lathe('base', [(.62, 0), (.64, .05), (.64, .72), (.60, .80), (.20, .84)], 56), ball('body', (0, .02, 1.22), .36, (.86, 1.25, .92), (math.radians(-18), 0, 0)), ball('breast', (0, .30, 1.36), .25, (.95, .95, 1.1))]
    def tube(pts, rad):   # beads along a curve, close enough to fuse
        pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, 26); C = np.stack([np.interp(t, range(len(pts)), pts[:, k]) for k in range(3)], 1); r = np.interp(t, range(len(pts)), rad)
        for _ in range(3): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
        for c, q in zip(C, r): P.append(ball('n', c, q))
    tube([(0, .38, 1.42), (0, .47, 1.66), (0, .44, 1.90), (0, .47, 2.08)], [.17, .115, .088, .10]); P.append(ball('head', (0, .50, 2.12), .115, (.82, 1.15, .95))); P.append(ball('beak', (0, .66, 2.09), .05, (.6, 1.6, .7)))
    for k in (-1, 0, 1): P.append(ball('crest', (k * .035, .47, 2.27), .030, (.8, .8, 2.0))); 
    tail = []
    for u in np.linspace(0, 1, 16):                        # the train: broad, sweeping down and back
        c = (0, -.28 - 1.05 * u, 1.20 - .78 * u ** 1.25); P.append(ball('t', c, .20 + .10 * math.sin(math.pi * u), (1.0 + 1.05 * u, .75, .42), (math.radians(35), 0, 0)))
    for s in (-1, 1): P.append(ball('wing', (s * .27, -.05, 1.25), .24, (.42, 1.45, .72), (math.radians(-22), 0, s * .1)))
    return P
made.append(fuse(peacock(), 'peacock', .026, 2, 9000, .008, 7))
# where one mass shades another
bpy.context.view_layer.update(); rs = np.random.default_rng(3); D = []
for i in range(40): u, v = (i + rs.random()) / 40, rs.random(); r = math.sqrt(u); a = v * TAU; D.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(max(.02, 1 - u)))))
mat = bpy.data.materials.new('yew')
for o in made:
    me = o.data; T = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); col = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = col; c = np.ones((len(me.vertices), 4), np.float32)
    for i, v in enumerate(me.vertices):
        n = v.normal; w = tot = 0.0
        for d in D:                                     # the sky, and half the ground's own light
            k = n.dot(d)
            if k <= .05: continue
            tot += k; p = v.co + n * .012
            if T.ray_cast(p, d, 1.6)[0] is None: w += k
        s = (w / tot if tot else 0.0); foot = min(1.0, .35 + max(0.0, v.co.z) * 2.6); c[i, :3] = (0.30 + 0.70 * (s if tot else .5)) * (0.55 + 0.45 * foot)
    col.data.foreach_set('color', c.ravel()); me.update(); me.materials.clear(); me.materials.append(mat); print(o.name, len(me.vertices), 'vertices', sum(len(p.vertices) - 2 for p in me.polygons), 'tris', [round(float(x), 2) for x in o.dimensions], flush=True)
for o in scene.objects: o.select_set(o in made)
bpy.context.view_layer.objects.active = made[0]
want = dict(filepath=os.path.join(ROOT, 'assets', 'models', 'topiary.gltf'), export_format='GLTF_SEPARATE', use_selection=True, export_apply=True, export_texcoords=False, export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_yup=True, export_animations=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys(); bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in props})
sys.path.insert(0, os.path.join(ROOT, 'tools')); import gltf_embed; gltf_embed.embed(want['filepath']); import subprocess; subprocess.run(['node', os.path.join(ROOT, 'tools', 'plants', 'compact.mjs'), want['filepath'].replace('.gltf', '.json')], check=True)
if '--preview' in sys.argv:
    sc = scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.world = bpy.data.worlds.new('w'); mat.use_nodes = True; nt = mat.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color'])
    for i, o in enumerate(made): o.location.x = (i - 3) * 2.1; o.rotation_euler[2] = math.radians(125 if o.name == 'peacock' else 0)
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(40))); bpy.context.object.data.energy = 3; bpy.ops.object.camera_add(location=(0, -17, 2.4), rotation=(math.radians(87), 0, 0)); sc.camera = bpy.context.object; sc.camera.data.lens = 38; sc.render.resolution_x, sc.render.resolution_y = 1500, 420; sc.render.filepath = '/tmp/topiary.png'; bpy.ops.render.render(write_still=True)
