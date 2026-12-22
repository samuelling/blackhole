#!/usr/bin/env python3
"""Wisteria for the iron tunnel: two hanging racemes and a leafy shoot, modelled petal by petal and photographed.

    python3 tools/blender/build_wisteria.py        (bpy as a module)

Writes assets/tex/wisteria.webp (colour with its own shadows, and the cut-out) and wisteria_n.webp (facing), 1024 x 768: a shoot of pinnate
leaves in the left half (0.60 x 0.90 m), a raceme in each quarter of the right (0.16 x 0.48 m). A raceme is some ninety pea flowers in a
spiral on a drooping stalk, the oldest open at the top, buds at the tip.
"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bakekit as K
from bakekit import unit, leaflet
g = np.random.default_rng(6)
def raceme(B, x0, y0, seed):
    q = np.random.default_rng(seed); L = .45; ax = lambda t: np.array([x0 + .010 * math.sin(t * 2.6 + seed), y0 - L * t, .006 * math.sin(t * 4)]); B.tube([ax(t) for t in np.linspace(0, .985, 40)], .0016, .0006, np.array([.16, .20, .07])); n = 104
    for i in range(n):
        t = .035 + .955 * (i / (n - 1)) ** .92; a = i * 2.39996; open_ = float(np.clip((.86 - t) / .30, 0, 1)); R = .013 + .020 * (1 - t) ** .7; d = unit(np.array([math.cos(a), .32 - .55 * t, math.sin(a)])); p0 = ax(t); c = p0 + d * R; B.tube([p0, p0 + d * R * .6 + np.array([0, -.002, 0]), c], .0006, .0009, np.array([.14, .10, .13]), 4)
        s = (.0045 + .0105 * open_ ** .8) * q.uniform(.88, 1.12); up = unit(np.array([0, 1.0, 0]) - d * d[1]); sd = np.cross(up, d); tone = q.uniform(.82, 1.15); lil = np.array([.44, .33, .78]) * tone; vio = np.array([.24, .11, .55]) * tone
        if open_ > .12:
            B.patch(lambda u, v: c + sd * (u - .5) * 2 * s * math.sin(math.pi * min(1, .16 + v * .84)) ** .55 * .98 + up * (v * 1.55 - .25) * s + d * (-.30 * (v - .15) * open_ + .20 * (abs(u - .5) * 2) ** 2 * (1 - open_ * .6)) * s * 1.3, 7, 6, lambda u, v: lil * (1.10 - .18 * v) if (abs(u - .5) > .16 or v > .42) else np.array([.80, .76, .52]))
        for k in (-1, 1): B.patch(lambda u, v: c + d * (u * 1.15) * s + sd * k * (.05 + .30 * math.sin(math.pi * u)) * s + up * ((v - .5) * .95 * math.sin(math.pi * (.12 + .8 * u)) - .30) * s, 6, 4, lambda u, v: vio * (.85 + .4 * u))
        B.patch(lambda u, v: c + d * (-.35 + .45 * v) * s + (sd * math.cos(u * math.tau) + up * math.sin(u * math.tau)) * .30 * s * math.sin(math.pi * (.15 + .7 * v)), 8, 4, lambda u, v: np.array([.16, .085, .13]))
def shoot(B, x0, y0):
    P = [np.array([x0, y0, 0.0])]; d = np.array([0.06, -1, 0.0])
    for k in range(40): d = unit(d + np.array([g.normal(0, .03), 0, g.normal(0, .02)])); P.append(P[-1] + d * .0205)
    B.tube(P, .0024, .0011, np.array([.12, .13, .06]))
    for k in range(17):
        q = P[1 + k * 2]; s = 1 if k % 2 else -1; L = .245 * (1 - .016 * k) * g.uniform(.86, 1.08); dd = unit(np.array([s * 1.0, -.45 - .035 * k + g.normal(0, .12), g.uniform(-.1, .45)])); R = [q]; m = 14
        for j in range(m): dd = unit(dd + np.array([0, -.055, -.012])); R.append(R[-1] + dd * L / m)
        B.tube(R, .0011, .0006, np.array([.16, .20, .07]), 5); base = np.array([.088, .165, .038]) * g.uniform(.82, 1.2)
        for j in range(6):
            c = R[2 + j * 2]; t = unit(R[3 + j * 2] - c); nn = np.array([g.normal(0, .25), g.normal(0, .25) + .15, 1.0]); sd = unit(np.cross(nn, t))
            for e in (-1, 1): leaflet(B, c, t * .55 + sd * e * .95 + np.array([0, -.16, 0]), nn + np.array([g.normal(0, .2), g.normal(0, .2), 0]), (.068 * (1 - .045 * j)) * g.uniform(.88, 1.1), .029, base * g.uniform(.85, 1.15))
        leaflet(B, R[-1], unit(R[-1] - R[-2]), np.array([0, .1, 1]), .064, .028, base)
W, H = 1024, 768; img = np.zeros((H, W, 4), np.float32); nor = np.zeros((H, W, 3), np.float32); nor[:] = (.5, .5, 1)
K.save_atlas('wisteria', 1024, 768, [(0, 0, K.take(lambda B: shoot(B, 0, -.01), .60, .90, 512, 768)), (512, 0, K.take(lambda B: raceme(B, 0, -.006, 1), .16, .48, 256, 768)), (768, 0, K.take(lambda B: raceme(B, 0, -.006, 5), .16, .48, 256, 768))])
