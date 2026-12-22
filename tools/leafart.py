"""leafart.py: one leaf of each of the garden's eight trees, drawn from its outline: colour, cut-out, relief and the order it turns in.

Species order matches src/senescence.js: lime, willow, red maple, sugar maple, sweetgum, paper birch, red oak, ginkgo."""
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
TAU = math.tau
frac = lambda x: x - math.floor(x)
tooth = lambda x: 1 - 2 * frac(x)
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
LUM_REF = 0.115                                   # every leaf's art is brought to this mean linear luminance; the shader divides by it
rs = np.random.RandomState(20261222)
def ang_diff(a, b):
    d = (a - b) % TAU; return d - TAU if d > math.pi else d
def qline(a, b, bend, n=10):
    mx, my, dx, dy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1]; cx, cy = mx - dy * bend, my + dx * bend
    return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t * t * b[1]) for t in (i / n for i in range(n + 1))]
def spline(P, n=14):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False): out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-1]); return np.array(out)

# ------------------------------------------------------------------ outlines: stalk joins at (0, 0), tip at (0, -1)
def drawn(right, sides, serr, serrA, pet, main=0.03):
    """A leaf from the right half of its outline (control points from the stalk round to the tip), toothed, with side veins (t, angle, length)."""
    R = spline(right); d = np.gradient(R, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))]); amp = serrA * np.clip(s / 0.25, 0, 1) * np.clip((s[-1] - s) / 0.12, 0, 1); saw = np.array([tooth(-q * serr) for q in s]); R = R + n * (amp * saw)[:, None] * -1
    out = [tuple(p) for p in R] + [(-p[0], p[1]) for p in R[::-1]]; veins = [([(0, 0), (0, -0.97)], main)]
    for t, ang, L in sides:
        for q in (-1, 1): a = (0, -t); b = (q * math.sin(ang) * L, -t - math.cos(ang) * L); veins.append((qline(a, b, 0.12 * q, 10), 0.013))
        for f in (0.45, 0.7):
            for q in (-1, 1): a = (q * math.sin(ang) * L * f, -t - math.cos(ang) * L * f); veins.append((qline(a, (a[0] + q * L * 0.24, a[1] + L * 0.10), 0.1 * q, 5), 0.007))
    return dict(outline=out, veins=veins, pet=pet)
def polar(lobes, base, w, pw, serr, serrA, notch, pet):
    def r_at(th):
        r = base
        for a, L in lobes: r = max(r, L * max(0, 1 - abs(ang_diff(th, a)) / w) ** pw)
        db = abs(ang_diff(th, math.pi))
        if db < notch: r *= 0.3 + 0.7 * (db / notch) ** 0.8
        return r * (1 + serrA * tooth(th / TAU * serr))
    raw = [(math.sin(th) * r_at(th), -math.cos(th) * r_at(th)) for th in (k / 1440 * TAU for k in range(1440))]
    by = r_at(math.pi) * 0.3; k = 1 / (by - min(p[1] for p in raw)); tf = lambda p: (p[0] * k, (p[1] - by) * k); veins = []
    for a, L in lobes:
        if L < base * 1.2: continue
        r = r_at(a) * 0.93; tip = (math.sin(a) * r, -math.cos(a) * r); main = qline((0, by), tip, 0.06 * (1 if a >= 0 else -1)); veins.append(([tf(p) for p in main], 0.028 if a == 0 else 0.021))
        for f in (0.28, 0.42, 0.56, 0.7, 0.82):
            p, q = main[int(round(f * 10))], main[min(10, int(round(f * 10)) + 1)]; d = math.atan2(q[1] - p[1], q[0] - p[0])
            for s in (-1, 1): an, ln = d + s * 0.78, L * 0.26 * (1 - f * 0.5); veins.append(([tf(x) for x in qline(p, (p[0] + math.cos(an) * ln, p[1] + math.sin(an) * ln), 0.08 * s, 5)], 0.008))
    return dict(outline=[tf(p) for p in raw], veins=veins, pet=pet)
def pinnate(wfn, vein_ts, pet, bend, vw=0.011):
    N = 720; Lf = [(-wfn(i / N, -1), -i / N) for i in range(N + 1)]; R = [(wfn(i / N, 1), -i / N) for i in range(N + 1)]; veins = [([(0, 0), (0, -0.98)], 0.028)]
    for t in vein_ts:
        for s in (-1, 1): t2 = min(0.99, t + bend); veins.append((qline((0, -t), (s * wfn(t2, s) * 0.92, -t2), 0.05 * s, 8), vw))
    return dict(outline=Lf + R[::-1], veins=veins, pet=pet)
def fan():
    A = 1.02; rA = lambda a: 0.93 + 0.05 * math.cos(a * 2.6) - 0.28 * math.exp(-(a / 0.065) ** 2) + 0.012 * math.sin(a * 31) + 0.008 * math.sin(a * 67 + 1)
    pts = [(0, 0)]
    for i in range(41): s = i / 40; a = -A * (0.35 + 0.65 * s ** 0.7); r = rA(-A) * s; pts.append((math.sin(a) * r, -math.cos(a) * r))
    for i in range(301): a = -A + 2 * A * i / 300; r = rA(a); pts.append((math.sin(a) * r, -math.cos(a) * r))
    for i in range(40, -1, -1): s = i / 40; a = A * (0.35 + 0.65 * s ** 0.7); r = rA(A) * s; pts.append((math.sin(a) * r, -math.cos(a) * r))
    k = 1 / -min(p[1] for p in pts); veins = []
    for i in range(37): a = -A * 0.97 + 2 * A * 0.97 * i / 36; r = rA(a) * 0.96; a0 = a * 0.35; veins.append(([(p[0] * k, p[1] * k) for p in qline((math.sin(a0) * 0.05, -math.cos(a0) * 0.05), (math.sin(a) * r, -math.cos(a) * r), 0.0, 8)], 0.0065))
    return dict(outline=[(p[0] * k, p[1] * k) for p in pts], veins=veins, pet=0.5)
def oak_w(t, s):
    env = 0.5 * math.sin(math.pi * min(1, t * 1.02)) ** 0.72 * min(1, (t / 0.16) ** 0.7); lob = abs(math.sin(math.pi * (t * 4.4 + 0.3 + (0.12 if s > 0 else 0)))); return env * (0.36 + 0.64 * lob ** 0.75) * (1 + 0.10 * (1 if lob > 0.9 else 0) * tooth(t * 40))
birch_w = lambda t, s: 0.37 * math.sin(math.pi * t ** 0.72) ** 0.92 * (1 + 0.055 * tooth(t * 24) + 0.025 * tooth(t * 60))
willow_w = lambda t, s: 0.068 * math.sin(math.pi * t ** 0.62) ** 0.85 * (1 + 0.04 * tooth(t * 60))
HEART = [(0.0, 0.0), (0.055, 0.07), (0.17, 0.105), (0.32, 0.055), (0.435, -0.09), (0.465, -0.28), (0.405, -0.49), (0.285, -0.68), (0.15, -0.835), (0.055, -0.93), (0.0, -1.0)]
# name, outline, summer colour (sRGB)
LEAVES = [
    ('lime', drawn(HEART, [(0.02, 1.35, 0.40), (0.10, 1.02, 0.44), (0.27, 0.90, 0.38), (0.43, 0.82, 0.31), (0.58, 0.78, 0.23), (0.72, 0.74, 0.15)], 26, 0.012, 0.42), (88, 150, 52)),
    ('willow', pinnate(willow_w, [0.08 + 0.065 * i for i in range(13)], 0.05, 0.1, 0.005), (112, 160, 62)),
    ('rubrum', polar([(0, 0.64), (0.98, 0.52), (-0.98, 0.52), (1.95, 0.26), (-1.95, 0.26)], 0.24, 0.66, 0.92, 70, 0.028, 0.45, 0.62), (90, 152, 54)),
    ('saccharum', polar([(0, 0.62), (0.88, 0.58), (-0.88, 0.58), (1.8, 0.38), (-1.8, 0.38)], 0.22, 0.56, 0.74, 24, 0.045, 0.5, 0.6), (84, 146, 50)),
    ('liquidambar', polar([(0, 0.64), (1.2, 0.6), (-1.2, 0.6), (2.35, 0.48), (-2.35, 0.48)], 0.2, 0.55, 1.15, 120, 0.012, 0.3, 0.7), (80, 148, 54)),
    ('papyrifera', pinnate(birch_w, [0.12, 0.21, 0.30, 0.39, 0.48, 0.57, 0.66, 0.75, 0.84], 0.32, 0.08), (98, 156, 54)),
    ('rubra', pinnate(oak_w, [t for t in ((k + 0.2) / 4.4 for k in range(4)) if 0.08 < t < 0.92], 0.18, 0.05, 0.014), (72, 140, 54)),
    ('biloba', fan(), (104, 158, 54)),
]
def noise(shape, scale):
    g = rs.rand(max(2, int(shape[0] / scale) + 2), max(2, int(shape[1] / scale) + 2)).astype(np.float32); z = ndi.zoom(g, (shape[0] / g.shape[0] + 0.01, shape[1] / g.shape[1] + 0.01), order=3)[:shape[0], :shape[1]]; return (z - z.mean()) / (np.abs(z - z.mean()).max() + 1e-6)
def cell(i, N=1024, fill=0.93):
    """Leaf i drawn tip up in a square of N px, stalk end at the bottom middle. Returns rgb (linear), a, n (x right, y up), order, and the leaf's length in cell units."""
    name, shape, col = LEAVES[i]; xs = [p[0] for p in shape['outline']]; ys = [p[1] for p in shape['outline']]; low = max(max(ys), shape['pet']); hw = max(abs(min(xs)), abs(max(xs)))
    L = N * fill / max(1 + low, 2 * hw); ox, oy = N / 2, N * (1 - (1 - fill) / 2) - low * L; P = lambda p: (ox + p[0] * L, oy + p[1] * L); W = H = N
    im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).polygon([P(p) for p in shape['outline']], fill=255); st = Image.new('L', (N, N), 0); sway = rs.uniform(-0.04, 0.04)
    ImageDraw.Draw(st).line([P(p) for p in qline((0, -0.03), (0, shape['pet']), sway, 10)], fill=255, width=max(3, int(0.024 * L)))
    blade = np.asarray(im, np.float32) / 255; stalk = np.asarray(st, np.float32) / 255; a = np.maximum(blade, stalk)
    vm = Image.new('L', (N, N), 0); dv = ImageDraw.Draw(vm); vn = Image.new('L', (N, N), 0); dn = ImageDraw.Draw(vn)
    for pts, w in shape['veins']: (dv if w >= 0.02 else dn).line([P(p) for p in pts], fill=255, width=max(1, int(round(w * L))))
    vmain = np.maximum(np.asarray(vm, np.float32) / 255, stalk); vmin = np.asarray(vn, np.float32) / 255; veins = np.maximum(vmain, vmin * 0.8) * a; dist = ndi.distance_transform_edt(blade > 0.5) / L
    near = np.clip(ndi.gaussian_filter(vmain, 0.03 * L) * 5.5 + ndi.gaussian_filter(vmin, 0.014 * L) * 2.2, 0, 1); blotch = noise((H, W), 0.2 * L)
    order = np.clip(0.12 + 0.72 * near - 0.3 * np.exp(-dist / 0.035) + 0.2 * blotch + 0.5 * stalk, 0, 1)
    h = 0.5 * np.sqrt(np.clip(dist / 0.22, 0, 1)) - 0.55 * ndi.gaussian_filter(veins, 0.007 * L) + 0.05 * noise((H, W), 0.03 * L) + 0.12 * noise((H, W), 0.3 * L); h = ndi.gaussian_filter(h, 0.004 * L); gy, gx = np.gradient(h); k = 0.055 * L
    n = np.dstack([-gx * k, gy * k, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    base = lin(np.array(col, np.float32) / 255); shade = (0.84 + 0.18 * np.clip(dist / 0.12, 0, 1)) * (1 + 0.10 * noise((H, W), 0.08 * L) + 0.10 * blotch + 0.05 * noise((H, W), 0.02 * L)); c = base[None, None] * shade[..., None]
    pale = lin(np.array([176, 196, 110], np.float32) / 255); c = c * (1 - 0.42 * veins[..., None]) + pale[None, None] * 0.42 * veins[..., None]; lum = c @ np.array([0.3, 0.59, 0.11], np.float32); c *= LUM_REF / (lum[blade > 0.5].mean() + 1e-6)
    return dict(name=name, rgb=np.clip(c, 0, 1).astype(np.float32), a=a, n=n.astype(np.float32), order=order.astype(np.float32), len=L / N, foot=low * L / N + (1 - fill) / 2, hw=hw)
