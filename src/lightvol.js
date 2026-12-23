// lightvol.js: the exhibit's light, as a volume.
//
// Every bulb, lantern, stalk and lamp post adds its light to a block of 60 cm cells over the garden: how much arrives there, of what colour,
// and which way it comes from. A surface then takes its light from the cell it is in, by the way it faces: the near side of a stem is lit and
// the far side is not, a lantern's pool falls off as it should, a canopy full of fairy lights glows from inside. (It was a flat map of pools
// painted on the ground, multiplied into whatever stood over it.) Two readings of one texture a pixel, whatever the number of lights.
//
// Each cell holds the sum of the lights' colours, and the sum of their directions weighted by brightness. How long that second sum is, against
// the first, says how much the light there is all from one side; the shader (LV_GLSL) turns the pair into the light on a surface facing n with
// Geomerics' reconstruction, which never goes negative behind and stays crisp in front. No light is stopped by what stands in its way.
import * as THREE from 'three';

export const LV = { x0: -50, z0: -40, y0: -0.35, sx: 100, sz: 100, sy: 9.9, nx: 160, nz: 160, ny: 18 };

export const LV_GLSL = /* glsl */`
uniform highp sampler3D uLV;
vec4 lvAt(vec3 p, out vec3 D){
  vec3 q = (p - vec3(${LV.x0.toFixed(2)}, ${LV.y0.toFixed(2)}, ${LV.z0.toFixed(2)})) / vec3(${LV.sx.toFixed(2)}, ${LV.sy.toFixed(2)}, ${LV.sz.toFixed(2)});
  vec2 e = smoothstep(vec2(0.0), vec2(0.03), q.xz) * smoothstep(vec2(1.0), vec2(0.97), q.xz);
  float k = e.x * e.y * (1.0 - smoothstep(0.96, 1.2, q.y)); D = vec3(0.0); if (k <= 0.0) return vec4(0.0);
  float y = clamp(q.y * ${LV.ny.toFixed(1)}, 0.5, ${(LV.ny - 0.5).toFixed(1)}) / ${(LV.ny * 2).toFixed(1)};   // the lower half of the block is colour, the upper half direction
  D = texture(uLV, vec3(q.x, y + 0.5, q.z)).xyz * k; return texture(uLV, vec3(q.x, y, q.z)) * k; }
float lvFace(float S, vec3 D, vec3 n){   // of the light arriving, how much lands on a surface facing n
  float l = length(D), r = min(l / max(S, 1e-5), 0.99), q = 0.5 * (1.0 + dot(D / max(l, 1e-6), n)), p = 1.0 + 2.0 * r, a = (1.0 - r) / (1.0 + r);
  return 0.25 * (a + (1.0 - a) * (p + 1.0) * pow(max(q, 0.0), p)); }
vec3 exhAt(vec3 p, vec3 n){ vec3 D; vec4 E = lvAt(p, D); return E.a < 1e-5 ? vec3(0.0) : E.rgb * lvFace(E.a, D, n); }
vec3 groundLight(vec2 xz){ return exhAt(vec3(xz.x, 0.12, xz.y), vec3(0.0, 1.0, 0.0)); }
`;

/** lights: { P: [x, y, z, ...], C: [r, g, b, ...], W: [power, ...] }. tex: the volume; remove(i): put light i out. */
export function createLightVolume(lights) {
  const { x0, y0, z0, sx, sy, sz, nx, ny, nz } = LV, N = nx * ny * nz, E = new Float32Array(N * 4), D = new Float32Array(N * 3);
  const dx = sx / nx, dy = sy / ny, dz = sz / nz, clampI = (v, n) => v < 0 ? 0 : v > n - 1 ? n - 1 : v;
  const lum = (r, g, b) => 0.3 * r + 0.55 * g + 0.15 * b;
  function add(i, sign = 1) {
    const { P, C, W } = lights, w = W[i] * sign; if (!w) return;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = C[i * 3], g = C[i * 3 + 1], b = C[i * 3 + 2], L = lum(r, g, b), R = 2.4 + 2.0 * Math.sqrt(Math.abs(w)), R2 = R * R;
    const i0 = clampI(Math.floor((x - R - x0) / dx), nx), i1 = clampI(Math.ceil((x + R - x0) / dx), nx), j0 = clampI(Math.floor((y - R - y0) / dy), ny), j1 = clampI(Math.ceil((y + R - y0) / dy), ny), k0 = clampI(Math.floor((z - R - z0) / dz), nz), k1 = clampI(Math.ceil((z + R - z0) / dz), nz);
    for (let k = k0; k <= k1; k++) { const vz = z - (z0 + (k + 0.5) * dz);
      for (let j = j0; j <= j1; j++) { const vy = y - (y0 + (j + 0.5) * dy), q = vz * vz + vy * vy; if (q > R2) continue; let o = (k * ny + j) * nx + i0;
        for (let a = i0; a <= i1; a++, o++) { const vx = x - (x0 + (a + 0.5) * dx), d2 = q + vx * vx; if (d2 >= R2) continue;
          const f = 1 - (d2 / R2) * (d2 / R2), s = w * f * f / (d2 + 0.22), id = s * L / Math.sqrt(d2 + 0.02), e = o * 4, t = o * 3;
          E[e] += s * r; E[e + 1] += s * g; E[e + 2] += s * b; E[e + 3] += s * L; D[t] += id * vx; D[t + 1] += id * vy; D[t + 2] += id * vz; } } }
  }
  for (let i = 0; i < lights.W.length; i++) add(i);
  const data = new Uint16Array(N * 2 * 4), H = THREE.DataUtils.toHalfFloat;
  function pack() {
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const o = (k * ny + j) * nx + i, a = ((k * ny * 2 + j) * nx + i) * 4, b = ((k * ny * 2 + j + ny) * nx + i) * 4;
      if (E[o * 4 + 3] < 1e-4) { data[a] = data[a + 1] = data[a + 2] = data[a + 3] = data[b] = data[b + 1] = data[b + 2] = 0; continue; }
      data[a] = H(E[o * 4]); data[a + 1] = H(E[o * 4 + 1]); data[a + 2] = H(E[o * 4 + 2]); data[a + 3] = H(E[o * 4 + 3]);
      data[b] = H(D[o * 3]); data[b + 1] = H(D[o * 3 + 1]); data[b + 2] = H(D[o * 3 + 2]); }
  }
  pack();
  const tex = new THREE.Data3DTexture(data, nx, ny * 2, nz); tex.format = THREE.RGBAFormat; tex.type = THREE.HalfFloatType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping; tex.unpackAlignment = 1; tex.needsUpdate = true;
  /** For what is worked out off the screen: brightness at a point. */
  const at = (x, y, z) => { const i = Math.floor((x - x0) / dx), j = clampI(Math.floor((y - y0) / dy), ny), k = Math.floor((z - z0) / dz); return i < 0 || k < 0 || i >= nx || k >= nz ? 0 : E[((k * ny + j) * nx + i) * 4 + 3]; };
  return { tex, at, remove(i) { add(i, -1); lights.W[i] = 0; pack(); tex.needsUpdate = true; } };
}
