#!/usr/bin/env python3
"""Leafy sprays for the garden's trees: a metre of branch end for each of eight species, modelled leaf by leaf and photographed from above.

    python3 tools/blender/build_canopy.py [species numbers... | pack]        (bpy as a module)

Writes assets/tex/trees_atlas.webp (colour with its own small shadows, and the cut-out), trees_atlas_n.webp (which way each leaf faces) and
trees_atlas_m.webp, the map the leaf-colour model reads: R = which leaf (so each turns and falls on its own), G = turn order within the leaf
(0 first: margins and between the veins; 1 last: along them), B = wood (twigs keep their colour).

A spray is a main shoot, its side shoots and theirs, leaves set along all of them as the species sets them: in pairs on the maples, one by one
to left and right on the lime and the birch, bunched at the ends on the oak, in whorls on the ginkgo's spurs, along hanging withies on the
willow. Leaves are the size they are (tools/leafart.py draws them), sixty to three hundred to a spray, tilted this way and that, folded a little
along the midrib and drooping at the tip. Layout (3072 x 1920): eight 768 px sprays in two rows, then eight single leaves of 384 px.
"""
import sys, os, math, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..')]
import bakekit as K, leafart as A, bpy
OUT = os.path.join(HERE, '..', '..', 'assets', 'tex'); CELL, LEAF = 768, 384; S = 1.1   # a card is 1.1 m of branch
unit = lambda v: v / (np.linalg.norm(v) + 1e-9)
def rot(v, a): c, s = math.cos(a), math.sin(a); return np.array([v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]])

#            blade (m)  node (m)  petiole tilt  laterals  their angle  subs  leaf from  droop
SP = [dict(b=0.076, node=0.040, set=56, lat=11, ang=54, sub=4, frm=0.12, droop=0.30, opp=False),
      dict(b=0.105, node=0.028, set=26, lat=0, ang=8, sub=0, frm=0.03, droop=0.10, opp=False, weep=True),
      dict(b=0.082, node=0.062, set=54, lat=10, ang=50, sub=4, frm=0.15, droop=0.28, opp=True),
      dict(b=0.100, node=0.074, set=56, lat=10, ang=50, sub=3, frm=0.18, droop=0.30, opp=True),
      dict(b=0.104, node=0.044, set=60, lat=9, ang=50, sub=3, frm=0.22, droop=0.26, opp=False),
      dict(b=0.062, node=0.036, set=52, lat=12, ang=44, sub=4, frm=0.10, droop=0.40, opp=False),
      dict(b=0.150, node=0.030, set=52, lat=9, ang=50, sub=2, frm=0.62, droop=0.22, opp=False, bunch=4),
      dict(b=0.064, node=0.050, set=50, lat=8, ang=38, sub=1, frm=0.06, droop=0.24, opp=False, whorl=4)]

def spray(i, g):
    q = SP[i]; shoots, leaves = [], []
    def shoot(p0, d, L, lv, r):
        n = max(5, int(L / 0.03)); P = [np.array(p0, float)]; d = unit(np.array(d, float)); bend = g.normal(0, 0.10 if q.get('weep') else 0.35)
        for k in range(n): d = unit(rot(d, bend / n + g.normal(0, 0.035)) + np.array([0, 0, -0.012 * lv])); P.append(P[-1] + d * L / n)
        P = np.array(P); shoots.append((P, r, max(0.0011, r * 0.35), lv)); return P
    def at(P, t): f = t * (len(P) - 1); k = min(len(P) - 2, int(f)); return P[k] + (P[k + 1] - P[k]) * (f - k), unit(P[k + 1] - P[k])
    def leaf(p, d, side, tw=0.0, sc=1.0, setd=None):
        a = math.radians(setd if setd is not None else q['set']) * side; dd = unit(rot(d, a) + np.array([0, 0, 0.10 - q['droop'] * g.uniform(0.4, 1.4)])) if side else unit(d + np.array([0, 0, -q['droop'] * 0.5]))
        dd = unit(rot(dd, g.normal(0, 0.16))); nn = np.array([g.normal(0, 0.30), g.normal(0, 0.30), 1.0]); leaves.append((np.array(p) + np.array([0, 0, 0.004 + 0.018 * g.random()]), dd, nn, q['b'] * sc * g.uniform(0.80, 1.16), g.random(), g.random() < 0.5))
    def dress(P, L, lv):
        n = max(1, int(L * (1 - q['frm']) / q['node'])); side = 1 if g.random() < 0.5 else -1
        for k in range(n):
            t = q['frm'] + (1 - q['frm']) * (k + 0.4 + g.uniform(-.15, .15)) / n; p, d = at(P, min(t, 0.985)); sc = 0.78 + 0.27 * math.sin(math.pi * min(1, 0.25 + 0.75 * t))
            if q['opp']: leaf(p, d, 1, sc=sc); leaf(p, d, -1, sc=sc)
            elif q.get('whorl'):
                for w in range(q['whorl']): leaf(p, d, 1 if w % 2 else -1, sc=sc * g.uniform(.8, 1.05), setd=g.uniform(20, 115))
            else: leaf(p, d, side, sc=sc); side = -side
        p, d = at(P, 0.995); leaf(p, d, 0, sc=0.92)
        for w in range(q.get('bunch', 0)): leaf(p, d, (-1) ** w, sc=g.uniform(.8, 1), setd=28 + 24 * w)
    if q.get('weep'):
        for k in range(15):                    # withies hanging side by side
            x = (k - 7) / 7 * 0.40 * S + g.normal(0, .014); P = shoot([x * 0.80, 0.02 + 0.10 * (x / S) ** 2 + g.uniform(0, .05), g.uniform(-.05, .05)], [x * 0.22, 1, 0], S * g.uniform(0.66, 0.97), 1, 0.0022); dress(P, S * 0.85, 1)
    else:
        M = shoot([0, 0.0, 0], [0, 1, 0], S * 0.88, 0, 0.0062); dress(M, S * 0.88, 0); n = q['lat']; side = 1
        ks = [(k, s) for k in range((n + 1) // 2) for s in (1, -1)] if q['opp'] else [(k, 1 if k % 2 else -1) for k in range(n)]; m = (n + 1) // 2 if q['opp'] else n
        for k, s in ks:
            t = 0.09 + 0.80 * (k + g.uniform(-.12, .12)) / max(1, m - 1); t = min(0.93, max(0.05, t)); p, d = at(M, t); L = S * 0.56 * (1 - t) ** 0.62 * min(1, (t + 0.30) / 0.42) * g.uniform(0.88, 1.1); a = math.radians(q['ang'] * (1 - 0.28 * t) + g.normal(0, 4)) * s
            Q = shoot(p, rot(d, a) + np.array([0, 0, g.uniform(-.10, .05)]), L, 1, 0.0034); dress(Q, L, 1)
            for j in range(q['sub']):
                u = 0.22 + 0.62 * (j + g.uniform(0, .5)) / q['sub']; p2, d2 = at(Q, u); s2 = 1 if j % 2 else -1; L2 = L * 0.48 * (1 - u) ** 0.5 * g.uniform(.8, 1.15)
                if L2 > 0.05: R = shoot(p2, rot(d2, math.radians(48 + g.normal(0, 5)) * s2) + np.array([0, 0, g.uniform(-.08, .06)]), L2, 2, 0.002); dress(R, L2, 2)
    return shoots, leaves

def build(i, g):
    art = A.cell(i, 1024); shoots, leaves = spray(i, g)
    nx, ny = 5, 8; gu, gv = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); gu, gv = gu.ravel(), gv.ravel(); quad = np.array([[r * nx + c, r * nx + c + 1, (r + 1) * nx + c + 1, (r + 1) * nx + c] for r in range(ny - 1) for c in range(nx - 1)])
    V, F, UV, C, ID = [], [], [], [], []; o = 0; foot = art['foot']
    for (p, d, n, b, h, flip) in leaves:
        cell = b / art['len']; y = unit(d); z = unit(n - y * np.dot(n, y)); x = np.cross(y, z); u = (gu - 0.5) * (-1 if flip else 1); lv = gv - 0.035; fold, curl = g.uniform(.10, .45), g.uniform(-.05, .5)
        loc = np.stack([u * cell, lv * cell, (np.abs(u) * fold - curl * np.clip(lv - 0.25, 0, 1) ** 2 * 0.7 + 0.03 * np.sin(u * 9 + h * 9)) * cell], 1)
        V.append(p + loc[:, :1] * x + loc[:, 1:2] * y + loc[:, 2:3] * z); F.append(quad + o); UV.append(np.stack([gu, gv], 1)); C.append(np.repeat([[g.uniform(.80, 1.18)] * 3], len(gu), 0)); ID.append(np.repeat([[h, 0, 0]], len(gu), 0)); o += len(gu)
    V = np.concatenate(V); F = np.concatenate(F); UV = np.concatenate(UV); C = np.concatenate(C); ID = np.concatenate(ID)
    TV, TF = [], []; o = 0
    for P, r0, r1, lv in shoots:
        n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); X = np.cross(T, [0, 0, 1.0]); X /= np.linalg.norm(X, axis=1, keepdims=True) + 1e-9; Y = np.cross(X, T); r = np.linspace(r0, r1, n)[:, None]
        ring = [P + (X * math.cos(a) + Y * math.sin(a)) * r for a in np.linspace(0, math.tau, 6)[:-1]]; TV.append(np.stack(ring, 1).reshape(-1, 3)); k = np.arange(n - 1)[:, None] * 5
        TF.append(np.concatenate([k + o + np.array([[j, (j + 1) % 5, (j + 1) % 5 + 5, j + 5]]) for j in range(5)])); o += n * 5
    TV, TF = np.concatenate(TV), np.concatenate(TF)
    # fit the card: everything inside x -0.5..0.5, y 0..1 of the card, the shoot's foot at the bottom middle
    vis = V[(UV[:, 0] > .2) & (UV[:, 0] < .8)]; hi = max(np.percentile(vis[:, 1], 99.7), 1e-3); hw = max(np.percentile(np.abs(vis[:, 0]), 99.5), 1e-3); k = min(0.975 * S / hi, 0.49 * S / hw); V *= k; TV *= k; print(f"{art['name']}: {len(leaves)} leaves, fitted x{k:.2f}, blade {SP[i]['b'] * k * 100:.1f} cm", flush=True)
    return art, V, F, UV, C, ID, TV, TF, k

def leaf_mats(art, tmp):
    def img(name, a, alpha=None):
        p = f'{tmp}/{name}.png'; q = np.clip(a, 0, 1); q = (np.dstack([q[..., 2], q[..., 1], q[..., 0]] + ([alpha] if alpha is not None else [])) * 65535).astype(np.uint16); cv2.imwrite(p, q); im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; return im
    import scipy.ndimage as ndi
    idx = ndi.distance_transform_edt(art['a'] < 0.5, return_distances=False, return_indices=True); rgb = art['rgb'][idx[0], idx[1]]   # colour carried out past the edge of the cut-out
    I = dict(c=img('lc', rgb, art['a']), n=img('ln', art['n'] * .5 + .5), o=img('lo', np.repeat(art['order'][..., None], 3, 2)))
    def shell(name):
        m, N, L = K._mat(name); t = N.new('ShaderNodeTexImage'); t.image = I['c']; t.interpolation = 'Cubic'; gt = N.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.5; L.new(t.outputs['Alpha'], gt.inputs[0])
        tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); o = N.new('ShaderNodeOutputMaterial'); L.new(gt.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(mx.outputs[0], o.inputs[0]); return m, N, L, t, mx
    out = {}
    m, N, L, t, mx = shell('c'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'Col'; k = N.new('ShaderNodeVectorMath'); k.operation = 'MULTIPLY'; L.new(t.outputs[0], k.inputs[0]); L.new(a.outputs['Color'], k.inputs[1]); e = N.new('ShaderNodeEmission'); L.new(k.outputs[0], e.inputs[0]); L.new(e.outputs[0], mx.inputs[2]); out['c'] = m
    m, N, L, t, mx = shell('n'); t2 = N.new('ShaderNodeTexImage'); t2.image = I['n']; nm = N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0; L.new(t2.outputs[0], nm.inputs['Color'])
    s = N.new('ShaderNodeSeparateXYZ'); L.new(nm.outputs[0], s.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'SIGN'; L.new(s.outputs['Z'], q.inputs[0]); f = N.new('ShaderNodeVectorMath'); f.operation = 'SCALE'; L.new(nm.outputs[0], f.inputs[0]); L.new(q.outputs[0], f.inputs['Scale'])
    ma = N.new('ShaderNodeVectorMath'); ma.operation = 'MULTIPLY_ADD'; L.new(f.outputs[0], ma.inputs[0]); ma.inputs[1].default_value = ma.inputs[2].default_value = (.5, .5, .5); e = N.new('ShaderNodeEmission'); L.new(ma.outputs[0], e.inputs[0]); L.new(e.outputs[0], mx.inputs[2]); out['n'] = m
    m, N, L, t, mx = shell('a'); d = N.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (1, 1, 1, 1); L.new(d.outputs[0], mx.inputs[2]); out['a'] = m
    m, N, L, t, mx = shell('m'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'Aux'; sx = N.new('ShaderNodeSeparateXYZ'); L.new(a.outputs['Vector'], sx.inputs[0]); t2 = N.new('ShaderNodeTexImage'); t2.image = I['o']; cx = N.new('ShaderNodeCombineXYZ'); L.new(sx.outputs['X'], cx.inputs['X']); s2 = N.new('ShaderNodeSeparateXYZ'); L.new(t2.outputs[0], s2.inputs[0]); L.new(s2.outputs['X'], cx.inputs['Y']); e = N.new('ShaderNodeEmission'); L.new(cx.outputs[0], e.inputs[0]); L.new(e.outputs[0], mx.inputs[2]); out['m'] = m
    return out
def flat(col, name):
    m, N, L = K._mat(name); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0]); return m

def render(i, tmp='/tmp/canopy'):
    os.makedirs(tmp, exist_ok=True); g = np.random.default_rng(100 + i); sc = K.reset(); art, V, F, UV, C, ID, TV, TF, k = build(i, g)
    lf = K.mesh('leaves', V, F, C, ID); uv = lf.data.uv_layers.new(name='uv'); uv.data.foreach_set('uv', UV[F.ravel()].astype(np.float32).ravel()); tw = K.mesh('twigs', TV, TF, np.repeat([[.1, .07, .05]], len(TV), 0))
    K.camera(0, S / 2, S, S); LM = leaf_mats(art, tmp); TM = dict(c=flat((0.105, 0.075, 0.050), 'tc'), n=K.mat_normal(), a=K.mat_white(), m=flat((0, 0.9, 1.0), 'tm'))
    def go(p, W, spp, bg, transp, fw=1.2):
        for ob, m in ((lf, LM[p]), (tw, TM[p])): ob.data.materials.clear(); ob.data.materials.append(m)
        K.world(bg); c = sc.cycles; c.samples = spp; c.max_bounces = 2; c.diffuse_bounces = 0; c.transparent_max_bounces = 24; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = fw; r = sc.render; r.resolution_x = r.resolution_y = W; r.resolution_percentage = 100; r.film_transparent = transp
        sc.view_settings.view_transform = 'Raw'; im = r.image_settings; im.file_format = 'PNG'; im.color_mode = 'RGBA'; im.color_depth = '16'; im.compression = 10; r.filepath = f'{tmp}/{i}{p}.png'; bpy.ops.render.render(write_still=True)
        a = cv2.imread(r.filepath, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535; return np.concatenate([a[..., 2::-1], a[..., 3:4]], -1)
    c = go('c', CELL, 32, (0, 0, 0), True); n = go('n', CELL, 24, (0, 0, 0), True); a = go('a', CELL, 64, (1, 1, 1), False); m = go('m', CELL // 2, 1, (0, 0, 0), True, 0.01)
    np.savez_compressed(f'{tmp}/{i}.npz', c=c, n=n, a=a[..., 0], m=m, k=k); return art

def pack(tmp='/tmp/canopy'):
    """The eight sprays and the eight single leaves, laid out and written."""
    import scipy.ndimage as ndi
    from PIL import Image
    W, H = CELL * 4, CELL * 2 + LEAF; C = np.zeros((H, W, 3), np.float32); AL = np.zeros((H, W), np.float32); Nm = np.zeros((H, W, 3), np.float32); Nm[:] = (.5, .5, 1); M = np.zeros((H // 2, W // 2, 3), np.float32); sizes = []
    lum = np.array([.3, .59, .11], np.float32)
    for i in range(8):
        z = np.load(f'{tmp}/{i}.npz'); x, y = (i % 4) * CELL, (i // 4) * CELL; c, n, a, m = z['c'], z['n'], z['a'], z['m']; al = c[..., 3]; solid = al > 0.02
        rgb = c[..., :3] / np.maximum(al, 1e-3)[..., None] * (0.10 + 1.0 * np.clip(a, 0, 1) ** 1.7)[..., None]; wood = cv2.resize(m[..., 2], (CELL, CELL), interpolation=cv2.INTER_NEAREST) > .5; lf = (al > .9) & ~wood
        lid = cv2.resize(m[..., 0], (CELL, CELL), interpolation=cv2.INTER_NEAREST); rgb = rgb * np.where(wood, 1.0, 0.72 + 0.56 * ((lid * 37.7) % 1.0))[..., None]   # no two leaves quite the same: age, angle, the dust on them
        rgb *= A.LUM_REF / (rgb[lf] @ lum).mean(); nn = n[..., :3] / np.maximum(n[..., 3], 1e-3)[..., None]
        idx = ndi.distance_transform_edt(al < 0.35, return_distances=False, return_indices=True); rgb, nn = rgb[idx[0], idx[1]], nn[idx[0], idx[1]]   # carried out past the edges, so nothing dark bleeds in as it shrinks
        al = al.copy(); al[:, :2] = al[:, -2:] = 0; al[:2] = 0; C[y:y + CELL, x:x + CELL] = rgb; AL[y:y + CELL, x:x + CELL] = al; Nm[y:y + CELL, x:x + CELL] = nn
        mm = m[..., :3].copy(); mm[..., 2] = (mm[..., 2] > .5); un = m[..., 3] < .5; k = ndi.distance_transform_edt(un, return_distances=False, return_indices=True); mm = mm[k[0], k[1]]; h = CELL // 2; M[y // 2:y // 2 + h, x // 2:x // 2 + h] = mm
        t = A.cell(i, 1024); rs = lambda q, w: cv2.resize(q, (w, w), interpolation=cv2.INTER_AREA); la = rs(t['a'], LEAF); k = ndi.distance_transform_edt(t['a'] < .5, return_distances=False, return_indices=True); X, Y = i * LEAF, 2 * CELL
        C[Y:Y + LEAF, X:X + LEAF] = rs(t['rgb'][k[0], k[1]], LEAF); AL[Y:Y + LEAF, X:X + LEAF] = la; Nm[Y:Y + LEAF, X:X + LEAF] = rs(t['n'] * .5 + .5, LEAF); M[Y // 2:Y // 2 + LEAF // 2, X // 2:X // 2 + LEAF // 2] = np.dstack([np.full((LEAF // 2,) * 2, .5), rs(t['order'], LEAF // 2), np.zeros((LEAF // 2,) * 2)])
        sizes.append(round(SP[i]['b'] * float(z['k']) / t['len'], 3))
    u8 = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype(np.uint8); p = lambda n: os.path.join(OUT, n)
    Image.fromarray(np.dstack([u8(A.srgb(C)), u8(AL)])).save(p('trees_atlas.webp'), quality=82, alpha_quality=88, method=6, exact=True)
    Image.fromarray(u8(cv2.resize(Nm, (W // 2, H // 2), interpolation=cv2.INTER_AREA))).save(p('trees_atlas_n.webp'), quality=84, method=6); Image.fromarray(u8(M)).save(p('trees_atlas_m.webp'), lossless=True, method=6)
    for n in ('trees_atlas', 'trees_atlas_n', 'trees_atlas_m'): print(n, os.path.getsize(p(n + '.webp')) // 1024, 'KB')
    print('a fallen leaf, stalk and all (m), for SIZE in src/leaves.js:', sizes)

if __name__ == '__main__':
    if 'pack' not in sys.argv[1:]:
        for i in ([int(v) for v in sys.argv[1:]] or range(8)): render(i)
    if 'pack' in sys.argv[1:] or not sys.argv[1:]: pack()
