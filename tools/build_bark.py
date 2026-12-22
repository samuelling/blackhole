#!/usr/bin/env python3
"""Bark for the five forms of tree: four scans from Poly Haven (CC0) and a birch, painted.

    python3 tools/build_bark.py <folder of scans>

bark_<form>_c: colour with its cracks shaded in; bark_<form>_n: normals. Lime and maples: bark_platanus; willow: bark_willow_02; oak: jolcham_oak_bark_01;
sweetgum and ginkgo: chinese_cedar_bark. The paper birch is drawn here: white paper with rows of lenticels, dark chevrons where limbs have been.
"""
import sys, os, numpy as np, cv2
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex'); N = 768
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
srgb = lambda x: np.where(np.clip(x, 0, 1) <= 0.0031308, 12.92 * np.clip(x, 0, 1), 1.055 * np.clip(x, 0, 1) ** (1 / 2.4) - 0.055)
rd = lambda n, m: cv2.imread(os.path.join(SRC, f'{n}_{m}.jpg'))[..., ::-1].astype(np.float32) / 255
def put(k, c, n):
    for t, a, q in (('c', srgb(c), 80), ('n', n, 84)): p = os.path.join(OUT, f'bark_{k}_{t}.webp'); cv2.imwrite(p, (np.clip(a, 0, 1)[..., ::-1] * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(os.path.basename(p), os.path.getsize(p) // 1024, 'KB', c.mean((0, 1)).round(3))
def scan(k, src, gain, sat=0.8):
    d, a, n = rd(src, 'diff'), rd(src, 'arm'), rd(src, 'nor')
    if d.shape[0] > d.shape[1]: m = d.shape[1]; d, a, n = d[:m], a[:m], n[:m]
    if src.startswith('jolcham'): b = 160; w = np.linspace(0, 1, b)[:, None, None]; f = lambda q, full: np.concatenate([full[m:m + b] * (1 - w) + q[:b] * w, q[b:]]); D, AA, NN = rd(src, 'diff'), rd(src, 'arm'), rd(src, 'nor'); d, a, n = f(d, D), f(a, AA), f(n, NN)   # half of a tall scan, its cut edge blended round
    rs = lambda q: cv2.resize(q, (N, N), interpolation=cv2.INTER_AREA); d, a, n = rs(lin(d)), rs(a), rs(n); L = d.mean(2, keepdims=True); put(k, (L + (d - L) * sat) * a[..., :1] ** 1.2 * np.array(gain), n)
scan('round', 'bark_platanus', (1.9, 1.95, 1.95)); scan('weep', 'bark_willow_02', (0.95, 0.92, 0.88)); scan('oak', 'jolcham_oak_bark_01', (1.35, 1.35, 1.3)); scan('cone', 'chinese_cedar_bark', (2.0, 2.1, 2.2), 0.6)
g = np.random.default_rng(5)
def tile(f, s): q = np.random.default_rng(s).random((f[0], f[1])).astype(np.float32); q = np.pad(q, 2, mode='wrap'); r = cv2.resize(q, (N * (f[1] + 4) // f[1], N * (f[0] + 4) // f[0]), interpolation=cv2.INTER_CUBIC); y, x = N * 2 // f[0], N * 2 // f[1]; return r[y:y + N, x:x + N]
h = 0.5 + 0.25 * (tile((9, 4), 1) - .5) + 0.2 * (tile((48, 7), 2) - .5) + 0.10 * (tile((180, 20), 3) - .5); c = np.ones((N, N, 3), np.float32) * np.array([0.62, 0.58, 0.51]) * (0.72 + 0.5 * tile((14, 5), 4) + 0.18 * (tile((90, 12), 6) - .5))[..., None]; c *= 1 + (np.array([.10, 0, -.10]) * (tile((6, 6), 7)[..., None] - .4))
D = np.zeros((N, N), np.float32)
for _ in range(330): y, x, w, t = g.random() * N, g.random() * N, g.uniform(10, 60), g.uniform(1.2, 3.6); [cv2.ellipse(D, (int(x + a), int(y + b)), (int(w / 2), max(1, int(t))), g.normal(0, 2), 0, 360, float(g.uniform(.45, 1)), -1, cv2.LINE_AA) for a in (-N, 0, N) for b in (-N, 0, N)]
for _ in range(5):                                  # where a limb was: a dark brow
    y, x, w = g.random() * N, g.random() * N, g.uniform(60, 110); [cv2.polylines(D, [np.array([[x + a - w, y + b + w * .5], [x + a - w * .4, y + b + w * .08], [x + a, y + b], [x + a + w * .4, y + b + w * .08], [x + a + w, y + b + w * .5]], np.int32)], False, 1.0, 9, cv2.LINE_AA) for a in (-N, 0, N) for b in (-N, 0, N)]
D = cv2.GaussianBlur(D, (0, 0), 0.8); D = np.clip(D * (0.6 + 0.8 * tile((60, 30), 9)), 0, 1); c = c * (1 - D[..., None] * .88) + np.array([.035, .030, .027]) * D[..., None] * .88; h = h - 0.10 * D; gy, gx = np.gradient(cv2.GaussianBlur(h, (0, 0), 1.0)); n = np.dstack([-gx * 26, gy * 26, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); put('birch', c, n * .5 + .5)
