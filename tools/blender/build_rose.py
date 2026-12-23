#!/usr/bin/env python3
"""A climbing rose for the arches and obelisks: a leafy shoot, and a cluster of double blooms, modelled and photographed.

    python3 tools/blender/build_rose.py        (bpy as a module)

Writes assets/tex/rose.webp and rose_n.webp, 1024 x 512: the shoot in the left half (0.5 m square, hung from its top edge), five blooms and
some buds with a few leaves in the right (0.36 m square). The blooms are near white-pink, for the garden to tint, arch by arch.
"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bakekit as K
from bakekit import unit, leaflet
g = np.random.default_rng(9); GREEN = np.array([.040, .092, .022])
def leaf(B, p, d, L, col):   # five leaflets, toothed, glossy
    d = unit(d); R = [p]
    for j in range(7): d = unit(d + np.array([0, -.05, -.03])); R.append(R[-1] + d * L * .62 / 7)
    B.tube(R, .0011, .0008, np.array([.10, .12, .045]), 5); nn = np.array([g.normal(0, .3), g.normal(0, .3), 1.0]); sd = unit(np.cross(nn, d))
    for j, s in ((3, .82), (5, 1.0)):
        for e in (-1, 1): leaflet(B, R[j], d * .45 + sd * e, nn + g.normal(0, .15, 3), L * .34 * s, L * .22 * s, col * g.uniform(.85, 1.15))
    leaflet(B, R[-1], d, nn, L * .42, L * .27, col)
def bloom(B, c, ax, R, tone):
    ax = unit(ax); u0 = unit(np.cross(ax, [.2, 1, .1])); v0 = np.cross(ax, u0); n = 34
    for k in range(n - 1, -1, -1):
        f = (k + .5) / n; a = k * 2.39996 + g.normal(0, .12); out = u0 * math.cos(a) + v0 * math.sin(a); sd = np.cross(ax, out); th = math.radians(6 + 92 * f ** 1.15); ln = R * (.42 + .62 * f ** .8); w = R * (.42 + .62 * f ** .7); base = c + out * R * .05 * f - ax * R * .12 * f
        def P(u, v, out=out, sd=sd, th=th, ln=ln, w=w, f=f, base=base):
            t2 = th * (.35 + .75 * v) + .55 * f * max(0, v - .72) / .28; dr = out * math.sin(t2) + ax * math.cos(t2); nrm = ax * math.sin(t2) - out * math.cos(t2); x = (u - .5) * 2; wd = w * math.sin(math.pi * min(.93, .13 + .62 * v)) ** .75; ln2 = ln * (v - .10 * abs(x) ** 2.4 * v + .035 * (1 - abs(x)) * v ** 6)
            return base + dr * ln2 + sd * x * wd * .62 + nrm * (.34 - .30 * f) * wd * x * x + nrm * .02 * R * math.sin(x * 7 + k) * v
        inner = np.array([.90, .52, .50]); outer = np.array([.92, .76, .74]); B.patch(P, 7, 7, lambda u, v, f=f: (inner * (1 - f) + outer * f) * (.72 + .34 * v) * tone * (1.0 if v < .95 else 1.06))
    for k in range(5): a = k / 5 * 6.283; out = u0 * math.cos(a) + v0 * math.sin(a); leaflet(B, c - ax * R * .12, out - ax * .35, ax, R * .7, R * .2, GREEN * 1.2)
def bud(B, c, ax, R): ax = unit(ax); u0 = unit(np.cross(ax, [.2, 1, .1])); v0 = np.cross(ax, u0); B.patch(lambda u, v: c + ax * (v * 2.3 - .2) * R + (u0 * math.cos(u * 6.283) + v0 * math.sin(u * 6.283)) * R * math.sin(math.pi * min(1, .16 + v * .84)) ** .8 * .72, 12, 9, lambda u, v: np.array([.85, .34, .36]) if v > .35 else GREEN * 1.4)
def shoot(B):
    P = [np.array([0, -.004, 0.0])]; d = np.array([.10, -1, 0.0])
    for k in range(40): d = unit(d + np.array([g.normal(0, .06), 0, g.normal(0, .03)])); P.append(P[-1] + d * .0112)
    B.tube(P, .0032, .0015, np.array([.10, .10, .040]))
    for k in range(15): s = 1 if k % 2 else -1; leaf(B, P[2 + int(k * 2.55)], np.array([s * g.uniform(.8, 1.2), -g.uniform(.0, .8), g.uniform(-.2, .7)]), g.uniform(.125, .175) * (1 - .012 * k), GREEN * g.uniform(.8, 1.35))
    for s in (-1, 1):                                       # two side shoots
        Q = [P[8 if s < 0 else 14]]; d = np.array([s * .8, -.7, .1])
        for k in range(14): d = unit(d + np.array([g.normal(0, .07), -.03, 0])); Q.append(Q[-1] + d * .0115)
        B.tube(Q, .0018, .0010, np.array([.10, .10, .040]))
        for k in range(6): leaf(B, Q[1 + 2 * k], np.array([(1 if k % 2 else -1) * 1.0, -g.uniform(-.2, .7), g.uniform(-.1, .6)]), g.uniform(.10, .15), GREEN * g.uniform(.8, 1.35))
def cluster(B):
    c0 = np.array([0, -.165, 0.0])
    for k in range(9): a = k / 9 * 6.283 + g.normal(0, .2); leaf(B, c0 + np.array([math.cos(a), math.sin(a), -.6]) * .03, np.array([math.cos(a), math.sin(a), -.1]), g.uniform(.10, .15), GREEN * g.uniform(.8, 1.3))
    for k, (x, y, z, r) in enumerate(((-.062, .052, .02, .046), (.058, .060, .015, .043), (.004, -.020, .05, .050), (-.078, -.052, .01, .040), (.080, -.046, .02, .044), (.012, .118, .0, .036))): B.tube([c0 + np.array([x * .2, y * .2 - .01, -.05]), c0 + np.array([x * .7, y * .7, z - .05]), c0 + np.array([x, y, z - .012])], .0016, .0014, GREEN * 1.8, 5); bloom(B, c0 + np.array([x, y, z]), np.array([x * 5 + g.normal(0, .12), y * 5 + .15, .95]), r, g.uniform(.9, 1.08))
    for x, y, r in ((-.125, .045, .012), (.128, .035, .011), (-.03, .150, .010), (.075, .128, .012), (-.02, -.118, .012)): B.tube([c0 + np.array([x * .4, y * .4, -.04]), c0 + np.array([x, y, .0])], .0014, .0012, GREEN * 1.8, 5); bud(B, c0 + np.array([x, y, .0]), np.array([x * 6, y * 6 + .3, .5]), r)
K.save_atlas('rose', 1024, 512, [(0, 0, K.take(shoot, .5, .5, 512, 512)), (512, 0, K.take(cluster, .36, .36, 512, 512))])
