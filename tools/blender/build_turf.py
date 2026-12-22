#!/usr/bin/env python3
"""A square of lawn, modelled blade by blade and photographed from above: the ground texture for mown grass.

    python3 tools/blender/build_turf.py [out dir]        (bpy as a module)

1.5 m a side, about 50,000 blades to the square metre: each a bent, tapering strip a few centimetres tall, most of them laid over the way the
mower went, with some straw and a scatter of clover, over dark thatch. Wrapped round its edges, so it repeats without a seam. The garden
grows blades of the same kind and colour near you (garden.js), so the near lawn runs into the far one without a line.
"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bakekit as K
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp'; L, N, R = 1.5, 112000, 1024
g = np.random.default_rng(11)

def clump(x, y, f, s):   # tiling value noise
    q = g.__class__(np.random.PCG64(s)).random((f, f)); u, v = x / L * f, y / L * f; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    Q = lambda i, j: q[i % f, j % f]; return (Q(i, j) * (1 - a) + Q(i + 1, j) * a) * (1 - b) + (Q(i, j + 1) * (1 - a) + Q(i + 1, j + 1) * a) * b

def blades(n):
    x, y = g.random(n) * L, g.random(n) * L; cl = 0.6 * clump(x, y, 9, 5) + 0.4 * clump(x, y, 23, 6)
    h = np.clip(g.normal(0.044, 0.010, n), 0.02, 0.075) * (0.75 + 0.5 * cl); w = g.uniform(0.0022, 0.0042, n)
    az = np.pi / 2 + g.normal(0, 0.85, n) + np.where(g.random(n) < 0.18, g.uniform(-np.pi, np.pi, n), 0); lean = g.uniform(0.35, 1.05, n); tw = az + np.pi / 2 + g.normal(0, 0.5, n)
    lx, ly, sx, sy = np.cos(az), np.sin(az), np.cos(tw), np.sin(tw); V, C = [], []
    base = np.stack([g.uniform(.020, .034, n), g.uniform(.034, .052, n), g.uniform(.008, .015, n)], 1); hue = g.normal(0, 1, n)
    tip = np.stack([0.118 + 0.030 * hue, 0.205 + 0.018 * hue, 0.046 + 0.006 * hue], 1) * (0.72 + 0.5 * cl + g.normal(0, .08, n))[:, None]
    st = g.random(n) < 0.05; tip[st] = np.array([0.34, 0.28, 0.13]) * g.uniform(.6, 1.1, (st.sum(), 1))
    for t in (0.0, 0.3, 0.62, 0.86, 1.0):
        wd = w * (1 - t ** 1.8) * (0.8 + 0.4 * np.sin(np.pi * min(1, t * 1.4))); cx, cy, cz = x + lx * h * lean * t * t, y + ly * h * lean * t * t, h * t * (1 - 0.32 * lean * t)
        k = np.clip(t * 1.25, 0, 1) ** 0.8; col = base * (1 - k) + np.clip(tip, 0.005, 1) * k
        for s in (-1, 1): V.append(np.stack([cx + s * sx * wd / 2, cy + s * sy * wd / 2, cz + 0.0006 * s], 1)); C.append(col)
    V = np.stack(V, 1).reshape(-1, 3); C = np.stack(C, 1).reshape(-1, 3); o = np.arange(n)[:, None] * 10
    F = np.concatenate([o + np.array([[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2]]) for i in range(4)], 0); return V, F, C, x, y

def clover(n):
    V, F, C = [], [], []; k = 0
    for _ in range(n):
        x, y, z, r, a0 = g.random() * L, g.random() * L, g.uniform(.026, .042), g.uniform(.006, .010), g.random() * 6.28; c = np.array([0.055, 0.125, 0.036]) * g.uniform(.8, 1.25)
        for q in range(3):
            a = a0 + q * 2.094; cx, cy = x + np.cos(a) * r, y + np.sin(a) * r; ring = [(cx + np.cos(b) * r * .92, cy + np.sin(b) * r * .92, z + .002 * np.cos(b - a)) for b in np.linspace(0, 2 * np.pi, 9)[:-1]]
            V += [(cx, cy, z - .0015)] + ring; C += [c * 1.35] + [c] * 8; F += [(k, k + 1 + i, k + 1 + (i + 1) % 8, k) for i in range(8)]; k += 9
    F = np.array(F)[:, :3]; return np.array(V), F, np.array(C)

sc = K.reset(); V, F, C, x, y = blades(N)
B = V.reshape(N, 10, 3); CB = C.reshape(N, 10, 3); parts, cols = [B], [CB]; m = 0.09
for dx in (-L, 0, L):
    for dy in (-L, 0, L):
        if dx == dy == 0: continue
        k = (x + dx > -m) & (x + dx < L + m) & (y + dy > -m) & (y + dy < L + m); parts.append(B[k] + np.array([dx, dy, 0])); cols.append(CB[k])
B = np.concatenate(parts); CB = np.concatenate(cols); n = len(B); o = np.arange(n)[:, None] * 10; F = np.concatenate([o + np.array([[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2]]) for i in range(4)], 0)
K.mesh('blades', B.reshape(-1, 3), F, CB.reshape(-1, 3)); v, f, c = clover(170); K.mesh('clover', v, f, c)
p = 0.2; K.mesh('thatch', [(-p, -p, 0), (L + p, -p, 0), (L + p, L + p, 0), (-p, L + p, 0)], [(0, 1, 2, 3)], np.tile([[0.030, 0.027, 0.012]], (4, 1)))
K.camera(L / 2, L / 2, L, L); print(n, 'blades', flush=True)
col = K.shoot('/tmp/turf_c.png', R, R, K.mat_attr('Col'), 24)[..., :3]; nor = K.shoot('/tmp/turf_n.png', R, R, K.mat_normal(), 24)[..., :3]; ao = K.shoot('/tmp/turf_a.png', R, R, K.mat_white(), 40, bg=(1, 1, 1))[..., 0]; hgt = K.shoot('/tmp/turf_h.png', R, R, K.mat_height(0, 0.06), 12)[..., 0]
np.savez_compressed(os.path.join(OUT, 'turf.npz'), col=col, nor=nor, ao=ao, hgt=hgt); print('ok', col.mean((0, 1)), ao.mean(), hgt.mean())
