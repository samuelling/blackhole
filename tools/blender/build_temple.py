#!/usr/bin/env python3
"""A small domed temple to close the long view: eight fluted columns on two steps, an entablature with dentils and a frieze of stars, a ribbed
copper dome, and an armillary sphere on top.

    python3 tools/blender/build_temple.py [--preview]        (bpy as a module)

Writes assets/models/temple.json (glTF), five meshes: temple_stone, temple_column (one, at the origin; the garden sets out eight), temple_dome (the
copper outside), temple_vault (its inside, with uvs: the garden paints a night sky on it) and temple_gilt. The capitals are the kind on the Tower of the Winds in Athens: one row of acanthus, a row of plain
water-leaves behind, a square slab on top. How much sky each point sees is kept in the vertex colours. Y up, centre of the floor at the origin,
its top at y = 0.16; the front, with the widest gap, faces +Z. The numbers the garden needs are in TEMPLE in src/field.js and src/follies.js.
"""
import bpy, math, os, sys, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
FLOOR, RC, HC = 0.16, 1.78, 2.52                       # floor height, columns' circle, columns' height
AZ = [28, 72, 115, 158, -158, -115, -72, -28]           # their bearings from the front, degrees
sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Bag:
    def __init__(s): s.V, s.F, s.UV, s.n = [], [], [], 0
    def put(s, V, F, uv=None): V = np.asarray(V, float).reshape(-1, 3); s.V.append(V); s.F += [tuple(int(i) + s.n for i in f) for f in F]; s.UV.append(np.zeros((len(V), 2)) if uv is None else np.asarray(uv, float)); s.n += len(V)
def lathe(prof, segs, mod=None, close=True):
    """Rings of (r, y) about Y, wound to face out when traced up the outside. mod(a, r, y, j) gives r and y back, changed."""
    n = len(prof); A = np.arange(segs) / segs * TAU; V = []
    for j, (r, y) in enumerate(prof):
        for a in A: q = (r, y) if mod is None else mod(a, r, y, j); V.append((math.sin(a) * q[0], q[1], math.cos(a) * q[0]))
    F = [(j * segs + i, j * segs + (i + 1) % segs, (j + 1) * segs + (i + 1) % segs, (j + 1) * segs + i) for j in range(n - 1) for i in range(segs)]; return V, F
def bez(a, c, b, n=8): return [tuple((1 - t) ** 2 * np.array(a) + 2 * (1 - t) * t * np.array(c) + t * t * np.array(b)) for t in np.linspace(0, 1, n + 1)[1:]]
def torus(p, r1, y1, out, n=8): a = p[-1]; m = ((a[0] + r1) / 2 + out * 2, (a[1] + y1) / 2); return p + bez(a, m, (r1, y1), n)
def cove(p, r1, y1, dep, n=8): return torus(p, r1, y1, -dep, n)
def box(c, s, rot, bev=0.006):
    x, y, z = np.array(s) / 2; b = bev; V = []; F = []
    for sy, q in ((-y, b), (-y + b, 0), (y - b, 0), (y, b)): V += [(-x + q, sy, -z + q), (x - q, sy, -z + q), (x - q, sy, z - q), (-x + q, sy, z - q)]
    for j in range(3): F += [(j * 4 + (i + 1) % 4, j * 4 + i, j * 4 + i + 4, j * 4 + (i + 1) % 4 + 4) for i in range(4)]
    F += [(0, 1, 2, 3), (15, 14, 13, 12)]; V = np.array(V); ca, sa = math.cos(rot), math.sin(rot); return np.stack([V[:, 0] * ca + V[:, 2] * sa + c[0], V[:, 1] + c[1], -V[:, 0] * sa + V[:, 2] * ca + c[2]], 1), F
S, D, K, G = Bag(), Bag(), Bag(), Bag()

# two steps and the floor: slabs in rings, their joints cut
def paved(a, r, y, j): return r, y
steps = [(2.36, -.06), (2.36, .066), (2.35, .076), (2.335, .080), (2.06, .080), (2.06, .146), (2.05, .156), (2.035, .160)]
S.put(*lathe(steps, 96))
rings = [2.035, 1.62, 1.18, .72, .30]; cnt = [28, 20, 14, 8]
V, F = [], []; g = np.random.default_rng(4)
for k in range(4):                                      # each slab its own block, four millimetres apart, not quite level with its neighbours
    ro, ri, n = rings[k] - .002, rings[k + 1] + .002, cnt[k]
    for i in range(n):
        a0, a1 = (i + .5 * (k % 2)) / n * TAU + .002 / ro, (i + 1 + .5 * (k % 2)) / n * TAU - .002 / ro; m = 5; y = FLOOR + g.uniform(-.0015, .0015); b = len(V)
        for r, h in ((ro, y - .02), (ro, y - .003), (ro - .003, y), (ri + .003, y), (ri, y - .003), (ri, y - .02)): V += [(math.sin(a) * r, h, math.cos(a) * r) for a in np.linspace(a0, a1, m)]
        F += [(b + j * m + q, b + j * m + q + 1, b + (j + 1) * m + q + 1, b + (j + 1) * m + q) for j in range(5) for q in range(m - 1)]
S.put(V, F); V, F = lathe([(.298, FLOOR - .02), (.298, FLOOR + .002), (.29, FLOOR + .006), (.24, FLOOR + .006), (.232, FLOOR + .002), (.225, FLOOR + .002), (.001, FLOOR + .002)], 48); S.put(V, F)   # a disc in the middle

# the columns
def column():
    B = Bag(); r0 = .145; y = FLOOR
    B.put(*box((0, y + .035, 0), (.42, .07, .42), 0, .008)); p = [(.205, y + .07)]; p = torus(p, .200, y + .135, .022); p += [(.186, y + .137), (.182, y + .145)]; p = cove(p, .168, y + .180, .016); p += [(.176, y + .184)]; p = torus(p, .172, y + .225, .015); p += [(.160, y + .228), (.158, y + .240)]; B.put(*lathe(p, 32))
    H0, H1 = y + .240, FLOOR + HC - .40; n = 18; fl = 18
    def flute(a, r, yy, j):
        t = (yy - H0) / (H1 - H0); e = float(sst(0.0, .03, t) * (1 - sst(.965, 1.0, t))); c = math.cos(fl * a); return r - .0135 * e * max(0.0, c) ** .62 * (r / r0), yy
    prof = [(.158, H0)] + [(r0 * (1 - .155 * t ** 1.7) + .010 * math.exp(-t * 45), H0 + (H1 - H0) * t) for t in np.concatenate([np.linspace(0, .05, 4), np.linspace(.05, .95, n - 8)[1:-1], np.linspace(.95, 1, 4)])]; B.put(*lathe(prof, fl * 6, flute))
    rt = r0 * .845; p = [(rt, H1)]; p = torus(p, rt + .002, H1 + .026, .011); p += [(rt + .003, H1 + .032)]
    # the capital: a bell, acanthus below, water-leaves above
    y0, h = H1 + .032, .285; bell = [(rt + .004 + .050 * t ** 2.6, y0 + h * t) for t in np.linspace(0, 1, 24)]
    def leaves(a, r, yy, j):
        t = (yy - y0) / h; d = 0.0
        for n_, ph, a0, a1, dep, curl in ((8, .5, .0, 1.0, .013, .034), (8, .0, .0, .56, .030, .050)):       # behind: tall plain leaves; in front: acanthus
            if not (a0 < t < a1): continue
            v = (t - a0) / (a1 - a0); u = ((a * n_ / TAU + ph) % 1.0) * 2 - 1; w = (1 - v ** 3.2) ** .6 * (.80 + .20 * math.sin(math.pi * min(1, v * 1.2)))
            if n_ == 8 and ph == 0: w *= 1 - .16 * abs(math.sin(v * math.pi * 5.5)) ** 1.4
            if abs(u) < w: e = 1 - abs(u) / w; d = max(d, dep * e ** .4 + curl * max(0.0, (v - .62) / .38) ** 1.7 * e ** .3 - .008 * math.exp(-(u / .08) ** 2) * (1 - v))
        return r + d, yy
    B.put(*lathe(p + bell, 96, leaves)); B.put(*box((0, y0 + h + .012, 0), (.40, .026, .40), 0, .006)); B.put(*box((0, y0 + h + .046, 0), (.45, .044, .45), 0, .010)); return B
C = column(); CV, CF = np.concatenate(C.V), C.F; O = Bag()   # the garden sets out the eight itself; here all stand, to shade one another
for d in AZ: a = math.radians(d); ca, sa = math.cos(a), math.sin(a); O.put(np.stack([CV[:, 0] * ca + CV[:, 2] * sa + sa * RC, CV[:, 1], -CV[:, 0] * sa + CV[:, 2] * ca + ca * RC], 1), CF)

# the entablature: two faces, a moulding, the frieze, dentils, the cornice; and back down the inside
Y = FLOOR + HC; ro = RC + .165; ri = RC - .165
p = [(ri, Y), (ro, Y), (ro, Y + .075), (ro + .008, Y + .077), (ro + .008, Y + .150)]; p = torus(p, ro + .024, Y + .172, .004, 4); p += [(ro + .026, Y + .182), (ro + .004, Y + .184), (ro + .004, Y + .345)]; p = torus(p, ro + .020, Y + .365, .004, 4)
p += [(ro + .022, Y + .372), (ro + .022, Y + .425)]; p = torus(p, ro + .075, Y + .440, .004, 4); p += [(ro + .185, Y + .446), (ro + .190, Y + .450), (ro + .190, Y + .492)]; p = torus(p, ro + .232, Y + .545, .010, 6); p += [(ro + .234, Y + .556), (ro + .10, Y + .575), (RC + .06, Y + .60)]; S.put(*lathe(p, 128))
S.put(*lathe([(ri + .02, Y + .60), (ri + .02, Y + .40), (ri, Y + .38), (ri, Y)], 128))
for i in range(84): a = i / 84 * TAU; S.put(*box((math.sin(a) * (ro + .046), Y + .398, math.cos(a) * (ro + .046)), (.080, .044, .052), a, .004))
for i in range(24):                                      # twenty-four stars on the frieze, one to an hour
    a = (i + .5) / 24 * TAU; n, R0, V, F = 6 if i % 2 else 8, .046, [], []; c = np.array([math.sin(a), 0, math.cos(a)]); t = np.array([math.cos(a), 0, -math.sin(a)]); o = c * (ro + .004) + np.array([0, Y + .264, 0]); V.append(o + c * .020)
    for k in range(n * 2): b = k / (n * 2) * TAU + math.pi / 2; r = R0 if k % 2 == 0 else R0 * .40; V.append(o + t * math.cos(b) * r + np.array([0, math.sin(b) * r, 0]) + c * .001)
    F = [(0, 1 + k, 1 + (k + 1) % (n * 2)) for k in range(n * 2)]; S.put(V, F)

# the dome: sixteen panels between rolled seams, on a low drum
Y2 = Y + .60; RD = RC + .05; HD = 1.34; seam = 16
def ribs(a, r, y, j): u = abs(((a * seam / TAU) + .5) % 1.0 - .5) * 2; w = .030 / max(r, .05) * seam / TAU * 2; k = max(0.0, 1 - u / max(w, 1e-3)) if u < w else 0.0; return r + .020 * k ** .5 * (1 if j > 2 else 0) + .006 * math.cos(math.pi * u) * 0, y + .012 * k ** .5 * (1 if j > 2 else 0)
D.put(*lathe([(RD + .055, Y2 - .02), (RD + .055, Y2 + .015), (RD + .012, Y2 + .05)] + [(RD * math.cos(math.pi / 2 * t) ** .92, Y2 + .055 + HD * math.sin(math.pi / 2 * t)) for t in np.linspace(0, .955, 26)] + [(.115, Y2 + HD + .066)], seam * 10, ribs))
V, F = lathe([(RD - .06, Y2 - .20), (RD - .06, Y2 + .02)] + [((RD - .06) * math.cos(math.pi / 2 * t), Y2 + .02 + (HD - .02) * math.sin(math.pi / 2 * t)) for t in np.linspace(.03, .995, 24)], 64); V = np.array(V); F = [f[::-1] for f in F]; hh = np.arccos(np.clip((V[:, 1] - Y2 - .02) / (HD - .02), 0, 1)) / (math.pi / 2) * .5; an = np.arctan2(V[:, 0], V[:, 2]); K.put(V, F, np.stack([.5 + np.sin(an) * hh, .5 + np.cos(an) * hh], 1))

# on top: a gilt armillary sphere on a turned foot
Yt = Y2 + .055 + HD; p = [(.125, Yt - .03), (.125, Yt + .012)]; p = torus(p, .085, Yt + .055, .02, 6); p = cove(p, .035, Yt + .14, .02, 8); p = torus(p, .032, Yt + .19, .022, 8); p += [(.016, Yt + .20), (.012, Yt + .27)]; G.put(*lathe(p, 28))
c0 = np.array([0, Yt + .50, 0.0])
def hoop(R, ax, w=.013, th=.006, n=56):
    ax = np.array(ax, float); ax /= np.linalg.norm(ax); u = np.cross(ax, [0, 1, 0] if abs(ax[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(ax, u); V = []
    for i in range(n): d = u * math.cos(i / n * TAU) + v * math.sin(i / n * TAU); V += [c0 + d * (R + s * th) + ax * q * w for s, q in ((1, -1), (1, 1), (-1, 1), (-1, -1))]
    G.put(V, [(i * 4 + k, ((i + 1) % n) * 4 + k, ((i + 1) % n) * 4 + (k + 1) % 4, i * 4 + (k + 1) % 4) for i in range(n) for k in range(4)])
tl = math.radians(42.4); pole = np.array([0, math.sin(tl), -math.cos(tl)]); ecl = math.radians(23.44); side = np.array([1, 0, 0.0]); up2 = np.cross(pole, side)
hoop(.235, side, .012); hoop(.232, pole, .016); hoop(.228, up2, .008); hoop(.226, pole * math.cos(ecl) + up2 * math.sin(ecl), .020, .004)   # meridian, equator, the other colure, the ecliptic: set for the latitude of Watertown
def rod(a, b, r, n=8): d = b - a; L = np.linalg.norm(d); d /= L; u = np.cross(d, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); G.put([p_ + (u * math.cos(i / n * TAU) + v * math.sin(i / n * TAU)) * r for p_ in (a, b) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
rod(c0 - pole * .32, c0 + pole * .36, .006); G.put(*[(np.array(q[0]) * 1.0 + c0, q[1]) for q in [lathe([(.001, -.036), (.026, -.026), (.036, 0), (.026, .026), (.001, .036)], 16)]][0]); u = np.cross(pole, side); G.put([c0 + pole * .42, c0 + pole * .33 + side * .03, c0 + pole * .33 + u * .03, c0 + pole * .33 - side * .03, c0 + pole * .33 - u * .03], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (4, 3, 2, 1)])

# ------------------------------------------------------------------ into Blender; weathering; how much sky each point sees
made = []
one = Bag(); one.put(O.V[0], CF)
for name, B in (('temple_stone', S), ('temple_dome', D), ('temple_vault', K), ('temple_gilt', G), ('temple_column', one), ('others', O)):
    V = np.concatenate(B.V); me = bpy.data.meshes.new(name); me.from_pydata([(v[0], -v[2], v[1]) for v in V], [], B.F); me.update(); me.validate(); ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    if name == 'temple_vault': uv = me.uv_layers.new(name='uv'); U = np.concatenate(B.UV); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); uv.data.foreach_set('uv', U[vi].astype(np.float32).ravel())
    for q in scene.objects: q.select_set(q is ob)
    bpy.context.view_layer.objects.active = ob
    for q in me.polygons: q.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(38)); made.append(ob)
bpy.context.view_layer.update(); allV, allF, k = [], [], 0
for o in made[:3] + made[5:]: allV += [v.co.copy() for v in o.data.vertices]; allF += [tuple(i + k for i in p.vertices) for p in o.data.polygons]; k = len(allV)
T = BVHTree.FromPolygons(allV, allF); rs = np.random.default_rng(3); Ds = []
for i in range(56): z = 1 - (i + .5) / 56 * 1.35; r = math.sqrt(max(0, 1 - z * z)); a = i * 2.39996; Ds.append((Vector((r * math.cos(a), r * math.sin(a), z)), 1.0 if z > 0 else .35))
for o in made:
    me = o.data; col = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color = col; c = np.ones((len(me.vertices), 4), np.float32)
    if o.name in ('temple_stone', 'temple_dome', 'temple_column'):
        for i, v in enumerate(me.vertices):
            n = v.normal; w = t = 0.0; p = v.co + n * .006
            for d, m in Ds:
                q = n.dot(d) * m
                if q <= .02: continue
                t += q; h = T.ray_cast(p, d, 1.1)
                w += q * (1.0 if h[0] is None else min(1.0, (h[3] / 1.1) ** .8) * .6)
            c[i, :3] = .22 + .78 * (w / t if t else 1) ** 1.15
    col.data.foreach_set('color', c.ravel()); me.update(); mt = bpy.data.materials.new(o.name); me.materials.append(mt); print(o.name, len(me.vertices), 'vertices', sum(len(p.vertices) - 2 for p in me.polygons), 'tris', flush=True)
# the column goes out standing at the origin, facing front
a = -math.radians(AZ[0]); me = made[4].data; co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); X, Z = co[:, 0].copy(), -co[:, 1]; ca, sa = math.cos(a), math.sin(a); X2, Z2 = X * ca + Z * sa, -X * sa + Z * ca - RC; co[:, 0], co[:, 1] = X2, -Z2; me.vertices.foreach_set('co', co.ravel()); me.update()
for o in scene.objects: o.select_set(o in made[:5])
want = dict(filepath=os.path.join(ROOT, 'assets', 'models', 'temple.gltf'), export_format='GLTF_SEPARATE', use_selection=True, export_apply=True, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_yup=True, export_animations=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys(); bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in props}); sys.path.insert(0, os.path.join(ROOT, 'tools')); import gltf_embed; gltf_embed.embed(want['filepath']); import subprocess; subprocess.run(['node', os.path.join(ROOT, 'tools', 'plants', 'compact.mjs'), '--uv', want['filepath'].replace('.gltf', '.json')], check=True); print('top', Yt + .92)
if '--preview' in sys.argv:
    sc = scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .85, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .7
    for o, col, m_, r_ in zip(made, ((.62, .57, .48), (.20, .42, .36), (.03, .05, .16), (.9, .62, .25)), (0, .2, 0, 1), (.7, .5, .6, .25)):
        mt = o.data.materials[0]; mt.use_nodes = True; nt = mt.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'MULTIPLY'; mx.inputs[1].default_value = col; nt.links.new(a.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[0], b.inputs['Base Color']); b.inputs['Metallic'].default_value = m_; b.inputs['Roughness'].default_value = r_
    bpy.ops.mesh.primitive_plane_add(size=40); bpy.ops.object.light_add(type='SUN', rotation=(math.radians(52), 0, math.radians(38))); bpy.context.object.data.energy = 3.4
    for nm, loc, tgt, ln in (('a', (3.2, -11.5, 1.7), (0, 0, 2.35), 40), ('b', (1.0, -3.6, 1.65), (.45, -1.7, 2.75), 45)):
        bpy.ops.object.camera_add(location=loc); cm = bpy.context.object; cm.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cm.data.lens = ln; sc.camera = cm; sc.render.resolution_x, sc.render.resolution_y = 760, 860; sc.render.filepath = f'/tmp/temple_{nm}.png'; bpy.ops.render.render(write_still=True)
