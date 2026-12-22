"""build_sky.py: nebula.c's raw panorama, graded and packed for the web.

    gcc -O3 -march=native -ffast-math -fopenmp nebula.c -o nebula -lm && ./nebula 4096 2048 neb.raw && python3 build_sky.py neb.raw 4096 2048

Written as assets/sky/nebula.webp: 8 bits a channel on a logarithmic curve, so the dark veils keep their steps and the core its brightness:
    stored = log2(1 + 64 c) / log2(1 + 64 * 2.6)      (field.js undoes it)
"""
import sys, os, numpy as np, cv2
from PIL import Image
MAX, K = 2.6, 64.0
def grade(a):
    a = np.maximum(a, 0); L = a @ np.array([.3, .59, .11], np.float32)
    a = np.maximum(L[..., None] + (a - L[..., None]) * 1.22, 0)                      # a little more colour
    k = np.clip(L / 0.045, 0, 1)[..., None]; k = k * k * (3 - 2 * k)
    return a * (np.array([0.62, 0.95, 1.7], np.float32) * (1 - k) + k)               # what is thin or in shadow goes to indigo
def main():
    f, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); a = np.fromfile(f, np.float32).reshape(H, W, 3)
    # the marcher's dither is one pixel wide: smooth it, wrapping round the seam
    p = np.concatenate([a[:, -8:], a, a[:, :8]], 1); p = cv2.GaussianBlur(p, (0, 0), 0.8); a = grade(p[:, 8:-8])
    e = np.log2(1 + K * np.clip(a, 0, MAX)) / np.log2(1 + K * MAX)
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'sky', 'nebula.webp')
    Image.fromarray((np.clip(e, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out, quality=int(sys.argv[4]) if len(sys.argv) > 4 else 90, method=6)
    # what it is worth as a light: the mean radiance within 40 degrees of the core, and everywhere else
    v = (np.arange(H) + .5) / H * np.pi; u = ((np.arange(W) + .5) / W - .5) * 2 * np.pi; sv = np.sin(v)[:, None]
    d = np.stack([sv * np.sin(u), np.cos(v)[:, None] * np.ones_like(u), -sv * np.cos(u)], -1); h = np.array([-0.187, 0.438, -0.879]); h /= np.linalg.norm(h)
    m = (d @ h) > np.cos(np.radians(40)); w = np.broadcast_to(sv, m.shape)
    E = lambda q: (a * (w * q)[..., None]).sum((0, 1)) * (np.pi / H) * (2 * np.pi / W)
    print('kB', os.path.getsize(out) // 1024, ' irradiance: core', E(m).round(3), ' the rest', E(~m).round(3))
    c = (d * (a.mean(-1) * w * m)[..., None]).sum((0, 1)); print('centre of light', (c / np.linalg.norm(c)).round(3))
if __name__ == '__main__': main()
