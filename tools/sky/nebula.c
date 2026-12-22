/* nebula.c: the nebula the bubble is flying toward, rendered once as a volume and saved as a panorama.
 *
 * A cloud of gas and dust about its own hot core, ray-marched: every sample along every line of sight is lit by the core through whatever
 * dust lies between (so pillars have bright rims facing it and dark backs), glows by itself where it is thin and near (ionised gas), and
 * hides what is behind it. Its shape is ridged noise folded through two rounds of domain warping, which is what draws gas into sheets and
 * filaments. Everything is in directions, so the result is an equirectangular map: +y up, u = atan2(x, -z) / 2pi + 1/2, v = 0 at the zenith.
 *
 *   gcc -O3 -march=native -ffast-math -fopenmp nebula.c -o nebula -lm && ./nebula 2048 1024 out.raw     (float32 RGB, linear)
 */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V v3(float x, float y, float z) { V a = { x, y, z }; return a; }
static inline V add(V a, V b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v3(a.x * s, a.y * s, a.z * s); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1.f / len(a)); }
static inline V cross(V a, V b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { float t = clampf((x - a) / (b - a), 0.f, 1.f); return t * t * (3.f - 2.f * t); }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
/* gradient noise, -1..1 */
static inline uint32_t h3(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return h; }
static const float GX[16] = { 1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, 0, -1, 0 }, GY[16] = { 1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, -1, 1, -1 }, GZ[16] = { 0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 1, 0, -1 };
static inline float gr(int x, int y, int z, float dx, float dy, float dz) { uint32_t h = h3(x, y, z) & 15; return GX[h] * dx + GY[h] * dy + GZ[h] * dz; }
static float ns(float x, float y, float z) {
  float fx = floorf(x), fy = floorf(y), fz = floorf(z); int i = (int)fx, j = (int)fy, k = (int)fz; x -= fx; y -= fy; z -= fz;
  float u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  float a = mixf(gr(i, j, k, x, y, z), gr(i + 1, j, k, x - 1, y, z), u), b = mixf(gr(i, j + 1, k, x, y - 1, z), gr(i + 1, j + 1, k, x - 1, y - 1, z), u);
  float c = mixf(gr(i, j, k + 1, x, y, z - 1), gr(i + 1, j, k + 1, x - 1, y, z - 1), u), d = mixf(gr(i, j + 1, k + 1, x, y - 1, z - 1), gr(i + 1, j + 1, k + 1, x - 1, y - 1, z - 1), u);
  return mixf(mixf(a, b, v), mixf(c, d, v), w); }
static float fbm(V p, int o) { float a = 0.5f, s = 0; for (int i = 0; i < o; i++) { s += a * ns(p.x, p.y, p.z); float t = p.x; p.x = 1.63f * p.x + 1.18f * p.z + 11.3f; p.z = -1.18f * t + 1.63f * p.z + 5.1f; p.y = p.y * 2.03f + 7.7f; a *= 0.5f; } return s; }
static float ridge(V p, int o) { float a = 0.5f, s = 0, prev = 1; for (int i = 0; i < o; i++) { float n = 1.f - fabsf(ns(p.x, p.y, p.z)) * 1.55f; n = n < 0 ? 0 : n * n; s += a * n * prev; prev = n; float t = p.x; p.x = 1.63f * p.x + 1.18f * p.z + 3.7f; p.z = -1.18f * t + 1.63f * p.z + 9.2f; p.y = p.y * 2.05f + 1.3f; a *= 0.52f; } return s; }

/* the nebula's own space: the core at the origin; we look at it from CAM, just outside its denser part */
static V HEAD, AX, AY, CAM;
static float SEED = 0;
/* density of dust and gas at p; det: octaves of the last fold */
static float dens(V p, int det, float *hot) {
  V q = add(p, v3(SEED, SEED * 0.37f, -SEED * 0.61f));
  V w = v3(fbm(add(mul(q, 1.15f), v3(3.1f, 0, 0)), 3), fbm(add(mul(q, 1.15f), v3(0, 17.7f, 0)), 3), fbm(add(mul(q, 1.15f), v3(0, 0, 41.3f)), 3));
  q = add(q, mul(w, 1.05f));
  V w2 = v3(fbm(add(mul(q, 3.1f), v3(7.7f, 1.f, 0)), 2), fbm(add(mul(q, 3.1f), v3(0, 23.1f, 4.f)), 2), fbm(add(mul(q, 3.1f), v3(2.f, 0, 61.3f)), 2));
  q = add(q, mul(w2, 0.28f));
  float r = len(p), base = fbm(mul(q, 1.5f), 3) + 0.04f, rd = ridge(mul(q, 1.55f), det);
  float shell = expf(-powf((r - 0.95f) / 0.62f, 2.f));                      /* most of it lies in a thick shell the core has blown out */
  float d = (rd - 0.46f) * 3.6f + base * 2.6f;
  d = clampf(d, 0.f, 3.0f) * (0.10f + shell) * ss(2.35f, 0.85f, r + 0.55f * ns(q.x * 0.9f, q.y * 0.9f, q.z * 0.9f));
  d *= ss(0.12f, 0.6f, r + 0.35f * rd);                                     /* the hollow round the core */
  if (hot) *hot = rd;
  return d; }
static float shadow(V p) {   /* light left of the core's, through the dust on the way */
  float r = len(p), tau = 0; V d = mul(p, -1.f / (r + 1e-5f)); const int N = 5; float ds = fminf(r, 0.62f) / N;
  for (int i = 0; i < N; i++) { V q = add(p, mul(d, ds * (i + 0.6f))); tau += dens(q, 3, 0) * ds; }
  return expf(-tau * 7.4f); }
static V render(V dir) {
  /* turn the panorama's direction into the nebula's space: HEAD looks straight at the core */
  float z = dot(dir, HEAD), x = dot(dir, AX), y = dot(dir, AY); V rd = v3(x, y, -z);
  V col = v3(0, 0, 0); float T = 1; const int N = 90; float tmax = 5.0f, t = 0.05f;
  uint32_t h = h3((int)(dir.x * 40000), (int)(dir.y * 40000), (int)(dir.z * 40000)); float jit = (h & 1023) / 1023.f;
  for (int i = 0; i < N; i++) {
    float ds = tmax / N * (0.55f + 0.9f * i / N); if (i == 0) t += ds * jit; V p = add(CAM, mul(rd, t)); float r = len(p); t += ds;
    if (r > 2.9f) { if (dot(p, rd) > 0) break; continue; }
    float hot, d = dens(p, 6, &hot);
    /* thin glowing gas: whitest at the core, then gold, amber, rose; oxygen's teal out where it is thin and faint */
    float g = expf(-r * 1.55f), near = expf(-r * r * 7.f);
    V gas = v3(1.0f, 0.60f, 0.25f); gas = add(mul(gas, ss(0.0f, 0.5f, g)), mul(v3(0.62f, 0.13f, 0.16f), 1.f - ss(0.0f, 0.5f, g)));
    gas = add(mul(gas, 1.f - near), mul(v3(1.25f, 1.02f, 0.74f), near));
    float thin = expf(-powf((d - 0.12f) / 0.13f, 2.f));
    V em = mul(gas, (0.13f * g * g * 1.6f + 0.95f * near) * (0.15f + 1.35f * hot * hot) );
    em = add(em, mul(v3(0.04f, 0.22f, 0.32f), thin * 0.20f * ss(0.45f, 1.1f, r) * ss(2.3f, 1.2f, r) * hot));
    em = add(em, mul(v3(0.05f, 0.09f, 0.40f), 0.055f * ss(0.8f, 1.5f, r) * ss(2.7f, 1.5f, r) * hot * hot));
    /* dust: lit by the core, forward-scattering, warm; its own colour goes from gold to brick to brown-violet with depth */
    if (d > 0.004f) {
      float s = shadow(p), fall = 1.f / (0.17f + r * r * 1.15f), cosT = dot(rd, mul(p, 1.f / (r + 1e-5f)));
      float ph = 0.55f + 0.9f * powf(clampf(-cosT * 0.5f + 0.5f, 0, 1), 3.f);
      float far = ss(0.7f, 1.7f, r); V alb = add(mul(v3(1.0f, 0.62f, 0.26f), s), mul(v3(0.70f, 0.17f, 0.09f), 1.f - s)); alb = add(mul(alb, 1.f - far), mul(v3(0.72f, 0.30f, 0.17f), far));
      V sc = mul(alb, s * fall * ph * 1.75f); sc = add(sc, mul(v3(0.008f, 0.013f, 0.034f), 0.6f * ss(0.5f, 1.3f, r)));   /* a little starlight on its dark side */
      float a = 1.f - expf(-d * ds * 6.0f);
      col = add(col, mul(sc, T * a)); T *= 1.f - a; }
    col = add(col, mul(em, T * ds * 1.7f));
    if (T < 0.01f) break; }
  /* the core itself: a small cluster, seen through whatever dust is in front */
  float c = clampf(z, -1, 1), th = acosf(c);
  col = add(col, mul(v3(1.0f, 0.86f, 0.62f), T * (3.4f * expf(-th * th * 1400.f) + 0.95f * expf(-th * 14.f))));
  /* and behind it all, thin veils right round the sky: teal and violet, cut by lanes of dark dust */
  { V q = add(mul(dir, 1.35f), v3(5.2f, 1.9f, 8.8f)); V w = v3(fbm(add(q, v3(9.f, 0, 0)), 4), fbm(add(q, v3(0, 21.f, 0)), 4), fbm(add(q, v3(0, 0, 33.f)), 4)); q = add(q, mul(w, 1.3f));
    float a = ss(-0.10f, 0.42f, fbm(mul(q, 1.2f), 5)), b = ridge(mul(q, 1.9f), 6), lane = ss(0.30f, 0.62f, ridge(add(mul(q, 1.4f), v3(4.f, 4.f, 4.f)), 5));
    float h = ss(-0.25f, 0.3f, fbm(add(mul(q, 0.8f), v3(50.f, 0, 0)), 3)); V c1 = v3(0.012f, 0.033f, 0.050f), c2 = v3(0.031f, 0.017f, 0.045f);
    V vc = add(mul(c1, h), mul(c2, 1.f - h)); col = add(col, mul(vc, T * a * (0.25f + 1.5f * b * b) * (1.f - 0.75f * lane))); }
  return col; }
int main(int n, char **a) {
  int W = n > 1 ? atoi(a[1]) : 1024, H = n > 2 ? atoi(a[2]) : 512; const char *out = n > 3 ? a[3] : "nebula.raw"; SEED = n > 4 ? atof(a[4]) : 0.f;
  float hx = n > 7 ? atof(a[5]) : -0.187f, hy = n > 7 ? atof(a[6]) : 0.438f, hz = n > 7 ? atof(a[7]) : -0.879f;
  HEAD = norm(v3(hx, hy, hz)); AX = norm(cross(HEAD, v3(0, 1, 0))); AY = cross(AX, HEAD); CAM = v3(0.16f, -0.10f, 2.55f);
  float *b = malloc(sizeof(float) * 3 * W * H);
  #pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float v = (j + 0.5f) / H * (float)M_PI, u = ((i + 0.5f) / W - 0.5f) * 2.f * (float)M_PI; V d = v3(sinf(v) * sinf(u), cosf(v), -sinf(v) * cosf(u));
    V c = render(d); float *o = b + 3 * (j * W + i); o[0] = c.x; o[1] = c.y; o[2] = c.z; }
  FILE *f = fopen(out, "wb"); fwrite(b, sizeof(float), 3 * (size_t)W * H, f); fclose(f); return 0; }
