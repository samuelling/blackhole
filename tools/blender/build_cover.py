#!/usr/bin/env python3
"""What grows flat on the soil of the beds: a square of low ground cover, modelled leaf by leaf and photographed from above.

    python3 tools/blender/build_cover.py [out dir]        (bpy as a module)

1.7 m a side, wrapped at its edges. Trailing periwinkle (pairs of glossy leaves along runners), rosettes of cranesbill (round, lobed leaves on
long stalks), mats of creeping thyme with a little flower in them; gaps left between, where the soil scan shows (tools/build_ground.py lays this
over it).
"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bakekit as K
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp'; L, R = 1.7, 1024; g = np.random.default_rng(23); VV, FF, CC = [], [], []; O = [0]
def noise(x, y, f, s): q = np.random.default_rng(s).random((f, f)); u, v = x / L * f, y / L * f; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); Q = lambda i, j: q[i % f, j % f]; return (Q(i, j) * (1 - a) + Q(i + 1, j) * a) * (1 - b) + (Q(i, j + 1) * (1 - a) + Q(i + 1, j + 1) * a) * b
def put(V, F, C):
    lo, hi = V[:, :2].min(0), V[:, :2].max(0)
    for dx in (-L, 0, L):
        for dy in (-L, 0, L):
            if hi[0] + dx < -.02 or lo[0] + dx > L + .02 or hi[1] + dy < -.02 or lo[1] + dy > L + .02: continue
            VV.append(V + np.array([dx, dy, 0])); FF.append(F + O[0]); CC.append(C); O[0] += len(V)
def frame(d, n): y = d / np.linalg.norm(d); z = n - y * (n @ y); z /= np.linalg.norm(z); return np.cross(y, z), y, z
def blade(p, d, n, ln, wd, col, fold=.3, curl=.3, out=None, rib=1.45):
    """One leaf: an outline of half-widths up its length, folded along the midrib."""
    t = np.linspace(0, 1, 8); w = out if out is not None else np.sin(np.pi * t ** 0.8) ** 0.8; x, y, z = frame(np.array(d, float), np.array(n, float)); V, C = [], []
    for k, (a, b) in enumerate(zip(t, w)):
        for s in (-1, 0, 1): V.append(p + x * s * b * wd / 2 + y * a * ln + z * (abs(s) * b * wd * .5 * fold - curl * a * a * ln * .4)); C.append(col * (rib if s == 0 else 1.0) * (0.86 + .22 * a))
    F = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(7) for j in range(2)]; put(np.array(V), np.array(F), np.array(C))
def lobed(p, n, a0, r, col, lobes=7):
    x, y, z = frame(np.array([math.cos(a0), math.sin(a0), 0.0]), np.array(n, float)); V, C = [p], [col * 1.5]; m = lobes * 6
    for k in range(m + 1):
        th = -2.75 + 5.5 * k / m; u = (k / m * lobes) % 1.0; rr = r * (0.74 + 0.26 * math.sin(math.pi * u) ** 0.7) * (1 + .05 * math.sin(k * 2.9)); V.append(p + (y * math.cos(th) + x * math.sin(th)) * rr + z * (0.10 * r * math.cos(u * math.tau) + .10 * r)); C.append(col * (1.12 if abs(u - .5) < .2 else .9))
    F = [(0, k, k + 1, 0) for k in range(1, m + 1)]; put(np.array(V), np.array(F), np.array(C))
# cranesbill: rosettes
for _ in range(96):
    x, y = g.random(2) * L
    if noise(np.array([x]), np.array([y]), 4, 3)[0] < .36: continue
    c = np.array([.052, .102, .028]) * g.uniform(.8, 1.25)
    for k in range(int(g.integers(12, 24))): a, d = g.random() * 6.28, g.uniform(.02, .13); lobed(np.array([x + math.cos(a) * d, y + math.sin(a) * d, .02 + .05 * (1 - d / .13) + g.uniform(0, .02)]), [math.cos(a) * d * 3 + g.normal(0, .2), math.sin(a) * d * 3 + g.normal(0, .2), 1], a, g.uniform(.020, .036), c * g.uniform(.75, 1.2))
# periwinkle: runners
for _ in range(260):
    x, y = g.random(2) * L
    if noise(np.array([x]), np.array([y]), 5, 8)[0] < .34: continue
    a = g.random() * 6.28; p = np.array([x, y, .012]); c = np.array([.036, .088, .030]) * g.uniform(.85, 1.3)
    for k in range(int(g.integers(8, 17))):
        a += g.normal(0, .22); p = p + np.array([math.cos(a), math.sin(a), 0]) * .021; p[2] = .012 + .014 * abs(math.sin(k * .6)); h = p + np.array([0, 0, .006 + g.random() * .012])
        for s in (-1, 1): b = a + s * g.uniform(.9, 1.5); blade(h, [math.cos(b), math.sin(b), g.uniform(-.1, .35)], [g.normal(0, .25), g.normal(0, .25), 1], g.uniform(.024, .038), g.uniform(.014, .020), c * g.uniform(.85, 1.2), .25, .3)
# thyme: mats of tiny leaves
n = 60000; x, y = g.random(n) * L, g.random(n) * L; k = (noise(x, y, 6, 21) * .65 + noise(x, y, 17, 22) * .35) > .47; x, y = x[k], y[k]; n = len(x); a, r = g.random(n) * 6.28, g.uniform(.0035, .0065, n); z = g.uniform(.004, .016, n); tx, ty = g.normal(0, .35, n), g.normal(0, .35, n); d = np.stack([np.cos(a), np.sin(a)], 1); e = np.stack([-np.sin(a), np.cos(a)], 1)
q = [d * -r[:, None], e * (r * .5)[:, None], d * r[:, None], e * (-r * .5)[:, None]]; V = np.stack([np.concatenate([np.stack([x, y], 1) + o, (z + (o[:, 0] * tx + o[:, 1] * ty))[:, None]], 1) for o in q], 1); fl = g.random(n) < .035; c = np.array([.092, .128, .058]) * g.uniform(.65, 1.35, (n, 1)); c[fl] = np.array([.42, .20, .38]) * g.uniform(.7, 1.2, (fl.sum(), 1)); z += fl * .006
VV.append(V.reshape(-1, 3)); FF.append(np.arange(n * 4).reshape(-1, 4) + O[0]); CC.append(np.repeat(c, 4, 0)); O[0] += n * 4
sc = K.reset(); V, F, C = np.concatenate(VV), np.concatenate([np.asarray(f) for f in FF]), np.concatenate(CC); print(len(F), 'faces', flush=True)
bad = F[:, 0] == F[:, 3]; K.mesh('cover', V, F[~bad], C); K.mesh('lobes', V, F[bad][:, :3], C); p = .2; soil = K.mesh('soil', [(-p, -p, 0), (L + p, -p, 0), (L + p, L + p, 0), (-p, L + p, 0)], [(0, 1, 2, 3)], np.zeros((4, 3))); K.camera(L / 2, L / 2, L, L)
ao = K.shoot('/tmp/cv_a.png', R, R, K.mat_white(), 48, bg=(1, 1, 1))[..., 0]; h = K.shoot('/tmp/cv_h.png', R, R, K.mat_height(0, .09), 12)[..., 0]; soil.hide_render = True
col = K.shoot('/tmp/cv_c.png', R, R, K.mat_attr('Col'), 32, transparent=True); nor = K.shoot('/tmp/cv_n.png', R, R, K.mat_normal(), 24, transparent=True); un = lambda q: np.concatenate([q[..., :3] / np.maximum(q[..., 3:], 1e-3), q[..., 3:]], -1)
np.savez_compressed(os.path.join(OUT, 'cover.npz'), col=un(col), nor=un(nor), ao=ao, hgt=h); print('ok covered', (col[..., 3] > .5).mean().round(3))
