#!/usr/bin/env python3
"""The ground's scans, packed two pictures to a material so nine of them fit where many GPUs stop at sixteen.

    python3 tools/build_ground.py <folder of scans>

<name>_c: colour with its own small shadows in it (sRGB).  <name>_n: which way the surface faces in x and y, and its height (linear).
Scans from Poly Haven, CC0 (2K diffuse, GL normal, AO/roughness, displacement): stadium_limestone_gravel_floor, gravel_floor_02, mud_forest,
scuffed_cement. The turf is modelled blade by blade (tools/blender/build_turf.py).
"""
import sys, os, numpy as np, cv2
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex'); N = 1024
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
srgb = lambda x: np.where(np.clip(x, 0, 1) <= 0.0031308, 12.92 * np.clip(x, 0, 1), 1.055 * np.clip(x, 0, 1) ** (1 / 2.4) - 0.055)
def rd(n, m):
    a = cv2.imread(os.path.join(SRC, f'{n}_{m}.jpg'), cv2.IMREAD_UNCHANGED).astype(np.float32); a /= 65535.0 if a.max() > 255 else 255.0; return a if a.ndim == 2 else a[..., ::-1]
rs = lambda a: cv2.resize(a, (N, N), interpolation=cv2.INTER_AREA)
def flat(c, k, s=180):   # take out most of the slow light and dark of a scan, which is what shows when it repeats
    m = np.tile(c.mean(2), (3, 3)); m = cv2.GaussianBlur(cv2.resize(m, (N * 3 // 4, N * 3 // 4), interpolation=cv2.INTER_AREA), (0, 0), s / 4); m = cv2.resize(m, (N * 3, N * 3))[N:2 * N, N:2 * N]; return c * ((m.mean() / m) ** k)[..., None]
def put(name, c, nor, h, q=(84, 88)):
    lo, hi = np.percentile(h, (1, 99)); h = np.clip((h - lo) / (hi - lo), 0, 1); n = np.stack([nor[..., 0], nor[..., 1], h], -1)
    for t, a, k in (('c', srgb(c), q[0]), ('n', np.clip(n, 0, 1), q[1])):
        p = os.path.join(OUT, f'gr_{name}_{t}.webp'); cv2.imwrite(p, (a[..., ::-1] * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, k]); print(os.path.basename(p), os.path.getsize(p) // 1024, 'KB', 'mean', c.mean((0, 1)).round(3) if t == 'c' else '')
def scan(name, src, tint, ao, sat=1.0, gain=1.0, fl=0.7):
    d, a, n, h = rs(lin(rd(src, 'diff'))), rs(rd(src, 'arm')), rs(rd(src, 'nor')), rs(rd(src, 'disp')); h = h if h.ndim == 2 else h[..., 0]
    L = d.mean(2, keepdims=True); c = flat(L + (d - L) * sat, fl) * np.array(tint) * gain * (a[..., :1] ** ao); put(name, c, n, h)
scan('lime', 'stadium_limestone_gravel_floor', (1.0, 1.0, 1.0), 0.8, 0.62, 1.02)
scan('chip', 'gravel_floor_02', (1.06, 0.99, 0.88), 1.3, 0.8, 1.12)
scan('soil', 'mud_forest', (1.0, 0.97, 0.94), 0.8, 0.62, 2.1, 0.8)
scan('stone', 'scuffed_cement', (1.12, 1.10, 1.08), 0.6, 0.55, 1.65, 0.6)
z = np.load(os.path.join(SRC, 'turf.npz')); ao = z['ao'] / z['ao'].mean(); c = z['col'] * np.clip(0.38 + 0.62 * ao, 0.2, 1.5)[..., None]; put('turf', flat(c, 0.6), z['nor'], z['hgt'])
