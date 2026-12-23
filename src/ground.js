// ground.js — what you walk on: turf, gravel walks, laid stone round the water, dark soil in the beds; the kerbs along the walks; and the grass.
//
// Four materials, two pictures each (tools/build_ground.py): colour with its own small shadows, and facing + height. Where two of them meet, the
// higher grain wins, so gravel lies between the blades and soil between the stones instead of one fading into the other. The paving is laid by
// the shader itself: courses of slabs round a centre, each with its own piece of stone, tone and very slight tilt, bevelled at the joints.
import * as THREE from 'three';
import { groundGeometry, FIELD_GLSL } from './field.js';

const TAU = Math.PI * 2;

// ----------------------------------------------------------------------- the walks, as shapes (metres)
export function pathShapes(layout) {
  const R = (x0, z0, x1, z1) => ({ t: 'r', x0, z0, x1, z1 }), C = (x, z, r) => ({ t: 'c', x, z, r }), b = layout.bench;
  const S = [C(0, 0, 12.75), R(-1.6, -13.9, 1.6, 13.9), R(-13.9, -1.6, 13.9, 1.6), R(-3.55, 18.2, 3.55, 36.8), R(-1.6, 12.4, 1.6, 18.4), R(-1.6, 36.6, 1.6, 55.3), R(-4.2, 50.4, 4.2, 55.3), R(-1.5, -25, 1.5, -12.4), C(b.x, b.z + 0.9, 2.5)];
  for (const s of [-1, 1]) S.push(R(Math.min(s * 12.4, s * 21), -1.5, Math.max(s * 12.4, s * 21), 1.5), C(s * 17.2, 0, 3.7));
  const cx = 0, cz = (layout.LZ0 + layout.LZ1) / 2, hx = layout.LX - 5.5, hz = (layout.LZ1 - layout.LZ0) / 2 - 5.5;
  const loop = (x, z) => { const dx = Math.abs(x - cx) - hx, dz = Math.abs(z - cz) - hz; return Math.abs(Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - 5.5) - 1.5; };
  const d1 = (s, x, z) => { if (s.t === 'c') return Math.hypot(x - s.x, z - s.z) - s.r; const dx = Math.abs(x - (s.x0 + s.x1) / 2) - (s.x1 - s.x0) / 2, dz = Math.abs(z - (s.z0 + s.z1) / 2) - (s.z1 - s.z0) / 2; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); };
  return { S, loop, dist: (x, z, skip = -1) => { let m = skip === 'loop' ? 1e9 : loop(x, z); for (let i = 0; i < S.length; i++) if (i !== skip) m = Math.min(m, d1(S[i], x, z)); return m; } };
}

// ----------------------------------------------------------------------- the kerbs: dressed stone, set on edge, end to end
export function createKerbs({ scene, layout, mat, lite, seed = 7 }) {
  let h = seed; const rnd = () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15; h = (h + 0x6d2b79f5) | 0; return ((h ^ (h >>> 14)) >>> 0) / 4294967296; };
  const W = 0.12, LEN = 0.52, UP = 0.052, DN = 0.07, P = pathShapes(layout), list = [];
  const walk = (pts, closed, me, out) => {   // along an edge: pts [x, z], out: which side is off the path
    const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = acc[acc.length - 1], n = Math.max(1, Math.round(L / LEN)); let k = 0;
    const at = d => { while (k < acc.length - 2 && acc[k + 1] < d) k++; while (k > 0 && acc[k] > d) k--; const t = (d - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k]), a = pts[k], b = pts[k + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    for (let i = 0; i < n; i++) { const a = at(L * i / n), b = at(L * (i + 1) / n); let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz); if (l < 0.1) continue; tx /= l; tz /= l;
      let nx = -tz, nz = tx; if (out(( a[0] + b[0]) / 2 + nx * 0.05, (a[1] + b[1]) / 2 + nz * 0.05) < 0) { nx = -nx; nz = -nz; }
      const x = (a[0] + b[0]) / 2 + nx * (W / 2 + 0.004), z = (a[1] + b[1]) / 2 + nz * (W / 2 + 0.004);
      if (P.dist(x, z, me) < W * 0.6 || P.dist(a[0], a[1], me) < 0.03 || P.dist(b[0], b[1], me) < 0.03) continue;
      if (Math.hypot(x, z) < 12.0 || z > 54.7) continue;                       // the parterre has its box edging; the gate its threshold
      list.push([x, z, Math.atan2(-tz, tx), l]); }
  };
  P.S.forEach((s, i) => { const inside = (x, z) => P.dist(x, z) ;
    if (s.t === 'c') { const pts = []; for (let k = 0; k <= 96; k++) pts.push([s.x + Math.cos(k / 96 * TAU) * s.r, s.z + Math.sin(k / 96 * TAU) * s.r]); walk(pts, true, i, inside); }
    else for (const e of [[s.x0, s.z0, s.x1, s.z0], [s.x1, s.z0, s.x1, s.z1], [s.x1, s.z1, s.x0, s.z1], [s.x0, s.z1, s.x0, s.z0]]) walk([[e[0], e[1]], [e[2], e[3]]], false, i, inside); });
  for (const side of [-1, 1]) { const pts = layout.loopS.map(s => [s.x + s.ox * 1.5 * side, s.z + s.oz * 1.5 * side]); pts.push(pts[0]); walk(pts, true, 'loop', (x, z) => P.loop(x, z)); }
  // three stones, each a worn block: a box rounded off at its edges, its faces a little uneven
  const geos = [0, 1, 2].map(v => { const g = new THREE.BoxGeometry(1, 1, 1, lite ? 5 : 9, 3, 3), p = g.attributes.position;
    const n = (x, y, z) => Math.sin(x * 9.1 + v * 4.7 + y * 3.3) * Math.sin(z * 7.7 + x * 5.3 + v) * 0.5 + Math.sin(x * 23.0 + z * 17.0 + v * 2.0 + y * 11.0) * 0.28;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      // subdivisions pulled out to the edges, so the bevel is a few millimetres and not a third of the stone
      const pull = (t, half, b) => { const s = Math.sign(t), a = Math.abs(t) * 2; return s * (a > 0.999 ? half : a < 0.34 ? a / 0.34 * (half - b) : (half - b) + 0 * a); };
      let X = x * LEN, Y = pull(y, (UP + DN) / 2, 0.011), Z = pull(z, W / 2, 0.011);
      if (Math.abs(x) > 0.499) X = Math.sign(x) * (LEN / 2 - 0.004);
      const ey = Math.abs(Math.abs(Y) - (UP + DN) / 2) < 1e-6, ez = Math.abs(Math.abs(Z) - W / 2) < 1e-6, ex = Math.abs(x) > 0.499;
      if (ey && ez) { Y -= Math.sign(Y) * 0.0045; Z -= Math.sign(Z) * 0.0045; } if (ey && ex) { Y -= Math.sign(Y) * 0.004; } if (ez && ex) { Z -= Math.sign(Z) * 0.004; }
      const w = n(X * 1.0, Y * 2.0, Z * 2.0); if (Y > 0) Y += w * 0.0032; Z += w * 0.0026 * Math.sign(Z || 1); p.setXYZ(i, X, Y + (UP - DN) / 2, Z); }
    const m = mergeByPosition(g); m.computeVertexNormals(); return m; });
  const cells = new Map(); list.forEach(s => { const k = Math.floor(s[0] / 18) + ',' + Math.floor(s[1] / 18); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  for (const L of cells.values()) { const by = [[], [], []]; for (const s of L) by[Math.floor(rnd() * 3)].push(s);
    by.forEach((A, v) => { if (!A.length) return; const im = new THREE.InstancedMesh(geos[v], mat, A.length);
      A.forEach(([x, z, a, l], i) => { e.set((rnd() - 0.5) * 0.045, a + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.016, 'YXZ'); p.set(x + (rnd() - 0.5) * 0.006, (rnd() - 0.5) * 0.01, z + (rnd() - 0.5) * 0.006); sc.set((l - 0.004) / LEN, 1, 1);
        im.setMatrixAt(i, M.compose(p, q.setFromEuler(e), sc)); const t = 0.8 + rnd() * 0.32, w = (rnd() - 0.5) * 0.06; im.setColorAt(i, c.setRGB(t * (1 + w), t, t * (1 - w))); });
      im.receiveShadow = true; im.castShadow = false; im.computeBoundingSphere(); scene.add(im); }); }
  return list.length;
}
function mergeByPosition(g) { const p = g.attributes.position, I = g.index.array, key = new Map(), pos = [], map = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e5) + ',' + Math.round(p.getY(i) * 1e5) + ',' + Math.round(p.getZ(i) * 1e5); let j = key.get(k); if (j === undefined) { j = pos.length / 3; key.set(k, j); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } map[i] = j; }
  const idx = []; for (let i = 0; i < I.length; i += 3) { const a = map[I[i]], b = map[I[i + 1]], c = map[I[i + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); o.setIndex(idx); return o; }

// ----------------------------------------------------------------------- shared by the turf and the blades that stand in it
const LAWN_GLSL = /* glsl */`
float ghash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ghash(i), ghash(i + vec2(1, 0)), f.x), mix(ghash(i + vec2(0, 1)), ghash(i + vec2(1, 1)), f.x), f.y); }
// the lawn's own light and dark: slow patches, and the mower's bands, which are the same grass laid toward you or away from you
vec3 lawnTone(vec2 p, vec2 toCam, float mown){
  float a = gnoise(p * 0.21 + 3.0), b = gnoise(p * 0.83 + 9.0), c = gnoise(p * 2.9);
  float band = clamp(sin(p.x * 3.14159 / 1.5) * 5.0, -1.0, 1.0);
  float t = 0.80 + 0.22 * a + 0.12 * b + 0.10 * c;
  t *= 1.0 + 0.17 * band * mown * toCam.y;
  return vec3(t) * mix(vec3(1.0), vec3(1.16, 1.03, 0.80), smoothstep(0.55, 0.95, b * 0.6 + c * 0.4) * 0.55); }
const vec3 TURF = vec3(0.72, 0.75, 0.90);   // how the modelled turf is graded for this garden`;

// ----------------------------------------------------------------------- the laid stone
const PAVING_GLSL = /* glsl */`
const float PR[11] = float[11](5.28, 5.86, 6.42, 6.60, 7.10, 7.72, 7.96,   2.58, 2.95, 3.12, 99.0);
const float PN[10] = float[10](46.0, 57.0, 113.0, 71.0, 52.0, 172.0, 1.0,   31.0, 66.0, 1.0);
const float PK[10] = float[10](0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,   0.0, 1.0, 0.0);
struct Slab { float joint; float tone; float dark; float brass; vec2 lean; vec2 uv; vec2 dx; vec2 dy; };
float ph1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
Slab slabAt(vec2 p, vec2 dpx, vec2 dpy, float px){
  Slab S; bool big = abs(p.x) < 10.0; vec2 q = p - (big ? vec2(0.0) : vec2(sign(p.x) * 17.2, 0.0)); float r = max(length(q), 1e-3); vec2 er = q / r, et = vec2(-er.y, er.x);
  int i = big ? 0 : 7; for (int k = 0; k < 6; k++) { if (r > PR[i + 1] && i != 5 && i != 8) i++; }
  float ra = PR[i], rb = PR[i + 1], n = PN[i], u = (atan(q.y, q.x) / 6.2831853 + 0.5) * n + float(i) * 0.37, id = floor(u), arc = 6.2831853 * r / n, fi = float(i) * 7.0 + (big ? 0.0 : p.x > 0.0 ? 100.0 : 200.0);
  float jl = id + 0.22 * (ph1(vec2(mod(id, n), fi)) - 0.5), jr = id + 1.0 + 0.22 * (ph1(vec2(mod(id + 1.0, n), fi)) - 0.5);   // no two slabs quite the same length
  if (u < jl) { jr = jl; id -= 1.0; jl = id + 0.22 * (ph1(vec2(mod(id, n), fi)) - 0.5); } else if (u > jr) { jl = jr; id += 1.0; jr = id + 1.0 + 0.22 * (ph1(vec2(mod(id + 1.0, n), fi)) - 0.5); }
  float dl = (u - jl) * arc, dr = (jr - u) * arc, di = r - ra, dox = rb - r, m = min(min(dl, dr), min(di, dox));
  vec2 side = m == dl ? -et : m == dr ? et : m == di ? -er : er;
  vec2 hid = vec2(mod(id, n) + 0.5, fi); float h1 = ph1(hid), h2 = ph1(hid + 3.7), h3 = ph1(hid + 9.1), see = clamp(0.011 / max(px, 1e-4), 0.0, 1.0);
  float wr = abs(dot(er, dpx)) + abs(dot(er, dpy)) + 1e-5, wt = abs(dot(et, dpx)) + abs(dot(et, dpy)) + 1e-5, wm = m == dl || m == dr ? wt : wr;   // how much of the way across a line one pixel takes in: a line finer than that is a tint, not a row of dots
  m += (gnoise(p * 34.0) - 0.5) * 0.006 * (1.0 - smoothstep(0.004, 0.012, wm));                                 // the arrises have worn unevenly
  S.joint = mix(1.0 - smoothstep(0.0022, 0.0062, m), max(0.0, min(m + 0.5 * wm, 0.0042) - max(m - 0.5 * wm, -0.0042)) / wm, smoothstep(0.002, 0.006, wm));
  S.lean = side * (1.0 - smoothstep(0.004, 0.022, m)) * 0.62 * see * (1.0 - smoothstep(0.006, 0.022, wm)) + (vec2(h2, h3) - 0.5) * 0.05;
  S.dark = PK[i]; S.tone = 0.80 + 0.36 * h1;
  float a = h2 * 6.2831853, ca = cos(a), sa = sin(a); mat2 M = mat2(ca, sa, -sa, ca); float k = 1.0 / 1.55;
  S.uv = M * p * k + vec2(h1, h3) * 9.0; S.dx = M * dpx * k; S.dy = M * dpy * k;
  // set into the big ring: a brass line, and twenty-four brass studs, one to an hour of the sky
  S.brass = 0.0; if (big) { float ld = abs(r - 6.51), line = mix(1.0 - smoothstep(0.0045, 0.0062, ld), max(0.0, min(ld + 0.5 * wr, 0.0053) - max(ld - 0.5 * wr, -0.0053)) / wr, smoothstep(0.002, 0.006, wr)), sw = max(wr, wt) * 0.6; float ha = (atan(q.y, q.x) / 6.2831853) * 24.0, hf = (fract(ha + 0.5) - 0.5) * 6.2831853 * r / 24.0; float sd = length(vec2(hf, r - 6.85));
    float stud = (1.0 - smoothstep(0.026 - sw, 0.029 + sw, sd)) * min(1.0, 0.045 / sw); S.brass = max(line, stud); if (stud > 0.5) { S.lean = (et * hf + er * (r - 6.85)) / 0.029 * 0.7; S.joint = 0.0; } }
  return S; }`;

// ----------------------------------------------------------------------- the ground itself, and the grass on it
export function createGround({ scene, U, P, TX, MASKUV, OWNM, lite, grassScale }) {
  // bank: the same ground where the brook has cut it (brook.js): turf down the slope, then bare earth, then stones, wet at the water's edge and silted over under it
  const make = bank => P.std({ color: 0xffffff, roughness: 1, side: bank ? THREE.DoubleSide : THREE.FrontSide }, {
    key: bank ? 'ground2b' : 'ground2', extra: sh => {
      if (bank) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBank; varying float vBank;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBank = aBank;');
      Object.assign(sh.uniforms, { tTC: { value: TX.gr_turf_c }, tTN: { value: TX.gr_turf_n }, tSC: { value: TX.gr_soil_c }, tSN: { value: TX.gr_soil_n }, tLC: { value: TX.gr_lime_c }, tLN: { value: TX.gr_lime_n }, tCC: { value: TX.gr_chip_c }, tCN: { value: TX.gr_chip_n }, tPC: { value: TX.gr_stone_c } });
      // nine pictures here + three masks + light volume + shadow map + environment + the view all round (for puddles) = 16 samplers: many GPUs (Apple's included) stop there, so no more
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
${bank ? 'varying float vBank;' : ''}
uniform sampler2D uGroundMask, uGroundMask2, uOwnMask, tTC, tTN, tSC, tSN, tLC, tLN, tCC, tCN, tPC; uniform vec4 uMeadow[2]; uniform vec3 uSeasonTint;
${FIELD_GLSL}${LAWN_GLSL}${PAVING_GLSL}
uniform float uRainNow; ${bank ? '' : 'uniform samplerCube uAround; uniform float uAroundOn;'}
vec3 nrmOf(vec3 t){ vec2 a = t.xy * 2.0 - 1.0; return vec3(a, sqrt(max(0.05, 1.0 - dot(a, a)))); }`)
        .replace('#include <map_fragment>', `
vec2 gq = vWPos.xz; ${MASKUV}
vec4 gm = texture2D(uGroundMask, muv), g2 = texture2D(uGroundMask2, muv);
float gcore = smoothstep(0.5, 0.95, texture2D(uGroundMask, muv, 5.0).b);   // 1 along the trodden middle of a path, falling to 0 at its edges
if (mout) { gm = vec4(1.0, 0.0, 0.0, 1.0); g2 = vec4(0.0, 1.0, 0.0, 1.0); gcore = 1.0; }
${bank ? `{ float bn = (vnoise(gq * 1.9) - 0.5) * 0.20 + (vnoise(gq * 6.7) - 0.5) * 0.09, hh = vBank + bn, s = smoothstep(0.27, 0.13, hh), p = smoothstep(0.10, 0.02, hh); gm = vec4(1.0 - s, s * (1.0 - p), s * p, 1.0); g2 = vec4(0.0, 1.0, smoothstep(0.12, 0.0, vBank + bn * 0.4), 1.0); gcore = 0.35; }
` : `if (length(gq - vec2(0.0, 12.0)) > landEdge(gq) - 0.55 * vnoise(gq * 1.3)) discard;   // the turf is torn off where the land ends
vec2 omv = (gq - vec2(${OWNM.x0.toFixed(1)}, ${OWNM.z0.toFixed(1)})) / ${OWNM.s.toFixed(1)}; if (texture2D(uOwnMask, omv).g > 0.3) discard;   // and cut away over the brook and the pond, whose banks are their own mesh
`}vec2 gdx = dFdx(gq), gdy = dFdy(gq); float gpx = max(length(gdx), length(gdy)); vec3 gto = cameraPosition - vWPos; vec2 gtc = normalize(gto.xz + 1e-4);
float mead = 0.0; for (int i = 0; i < 2; i++) mead = max(mead, 1.0 - smoothstep(uMeadow[i].z - 1.6, uMeadow[i].z, distance(gq, uMeadow[i].xy)));
float fld0 = fieldF(gq), gsw = swathF(gq), fld = fld0 * mix(0.22, 1.0, gsw);   // beyond the wall line the lawn runs out into field: mown, with swaths of meadow

// turf: the modelled square, laid twice at different turns so it does not repeat
vec2 uL = gq / 1.5, uL2 = mat2(0.8, 0.6, -0.6, 0.8) * gq / 1.83 + 0.37; float lm = smoothstep(0.38, 0.62, vnoise(gq * 0.7 + 5.0));
vec3 cL = mix(texture2D(tTC, uL).rgb, texture2D(tTC, uL2).rgb, lm) * TURF * lawnTone(gq, gtc, (1.0 - mead) * (1.0 - fld0 * 0.6)) * uSeasonTint;
vec3 nL = texture2D(tTN, uL).xyz; cL *= mix(vec3(1.0), vec3(1.22, 1.04, 0.62), mead * 0.6);
cL = mix(cL, cL * vec3(0.72, 0.80, 0.55), fld * gsw); cL *= mix(vec3(1.0), vec3(1.12, 1.02, 0.8), workF(gq));

// soil, dark and open
vec2 uS = gq / 1.7; vec3 cS = texture2D(tSC, uS).rgb * (0.78 + 0.44 * vnoise(gq * 0.9)), nS = texture2D(tSN, uS).xyz;

// gravel: limestone rolled hard where feet go, loose chippings gathered at the sides
vec2 uG = gq / 2.0, uG2 = mat2(0.28, 0.96, -0.96, 0.28) * gq / 2.3 + 0.61, uC = gq / ${bank ? '4.4' : '1.55'}; float gv = vnoise(gq * 0.55 + 2.0);
vec3 lA = texture2D(tLC, uG).rgb, lB = texture2D(tLC, uG2).rgb, nG = texture2D(tLN, uG).xyz, cC = texture2D(tCC, uC).rgb, nC = texture2D(tCN, uC).xyz;
float loose = smoothstep(${bank ? '-0.9, -0.5' : '0.30, 0.62'}, nC.z * 0.42 + (1.0 - gcore) * 0.62 + (gv - 0.5) * 0.42 - nG.z * 0.12);
vec3 cG = mix(mix(lA, lB, smoothstep(0.4, 0.6, vnoise(gq * 0.45))), cC, loose) * (0.84 + 0.26 * vnoise(gq * 0.31 + 4.0)) * mix(0.86, 1.05, gcore);
cG = mix(cG, vec3(0.055, 0.062, 0.026) * (0.6 + 0.9 * nC.z), (1.0 - gcore) * smoothstep(0.56, 0.86, vnoise(gq * 1.9 + 11.0)) * 0.5);   // moss and leaf mould creeping in from the edges
vec3 nGG = mix(nrmOf(nG) * vec3(1.5, 1.5, 1.0), nrmOf(nC) * vec3(1.25, 1.25, 1.0), loose); float hG = mix(nG.z, nC.z, loose);

// which lies here: the masks say roughly where, the grain of each decides the edge
float bG = gm.b, bS = gm.g, bL = gm.r, bP = clamp(1.0 - (gm.r + gm.g + gm.b), 0.0, 1.0), ew = 0.22, en = (vnoise(gq * 9.0) - 0.5) * 0.12;
float kL = bL * 1.5 + nL.z * 0.35, kS = bS * 1.5 + nS.z * 0.30 + en, kG = bG * 1.5 + hG * 0.35 - en, kM = max(kL, max(kS, kG)) - ew;
float wL = max(kL - kM, 0.0) * step(0.02, bL), wS = max(kS - kM, 0.0) * step(0.02, bS), wG = max(kG - kM, 0.0) * step(0.02, bG), wT = max(wL + wS + wG, 1e-4); wL /= wT; wS /= wT; wG /= wT;
float wP = smoothstep(0.44, 0.56, bP); wL *= 1.0 - wP; wS *= 1.0 - wP; wG *= 1.0 - wP;

vec3 cP = vec3(0.0), nP = vec3(0.0, 0.0, 1.0); float gBrass = 0.0, rP = 0.8;
if (wP > 0.001) { Slab sl = slabAt(gq, gdx, gdy, gpx); vec3 st = textureGrad(tPC, sl.uv, sl.dx, sl.dy).rgb; float sl0 = dot(st, vec3(0.33)), sl1 = dot(textureGrad(tPC, sl.uv + vec2(0.0016, 0.0), sl.dx, sl.dy).rgb, vec3(0.33)), sl2 = dot(textureGrad(tPC, sl.uv + vec2(0.0, 0.0016), sl.dx, sl.dy).rgb, vec3(0.33));
  cP = st * vec3(1.28, 1.42, 1.58) * sl.tone; cP = mix(cP, sl0 * vec3(0.40, 0.45, 0.53) * sl.tone, sl.dark);
  float li = vnoise(gq * 5.3 + 3.0) * 0.6 + vnoise(gq * 17.0) * 0.4; cP = mix(cP, vec3(0.36, 0.36, 0.27), smoothstep(0.66, 0.76, li) * 0.35 * (1.0 - sl.dark));   // lichen
  cP *= 0.86 + 0.24 * vnoise(gq * 1.1 + 8.0); vec3 grout = mix(vec3(0.075, 0.062, 0.042), vec3(0.045, 0.062, 0.018), smoothstep(0.4, 0.7, vnoise(gq * 2.6)));
  cP = mix(cP, grout, sl.joint); nP = normalize(vec3(sl.lean + vec2(sl0 - sl1, sl0 - sl2) * 1.6 * (1.0 - sl.joint), 1.0)); rP = mix(0.62 + 0.25 * li, 0.95, sl.joint); rP = mix(rP, 0.5, sl.dark * (1.0 - sl.joint));
  gBrass = sl.brass * wP; cP = mix(cP, vec3(0.95, 0.66, 0.28), sl.brass); rP = mix(rP, 0.27, sl.brass); }

vec3 gN = vec3(nrmOf(nL).xy * 0.55, 1.0) * wL + nrmOf(nS) * vec3(1.3, 1.3, 1.0) * wS + nGG * wG + nP * wP;
float gRough = 0.92 * wL + 0.95 * wS + 0.93 * wG + rP * wP, gWet = g2.b * (wG + wP + wS * 0.5);
vec3 gAlb = (cL * wL + cS * wS + cG * wG + cP * wP) * mix(1.0, g2.g, 0.9) * mix(1.0, 0.55, gWet * (1.0 - gBrass));
${bank ? 'gAlb = mix(gAlb, gAlb * mix(vec3(0.24, 0.235, 0.22), vec3(0.58, 0.53, 0.46), vnoise(gq * 7.0)), wG); gAlb = mix(gAlb, vec3(0.052, 0.050, 0.036) * (0.7 + 0.6 * nC.z), smoothstep(-0.04, -0.42, vBank) * 0.85);' : ''}
diffuseColor.rgb *= gAlb;
// rain stands in the hollows of a path and on worn flags, stones showing through it, and is the last thing to dry
float pud = 0.0; ${bank ? '' : `if (uRainWet > 0.3) { float hol = vnoise(gq * 0.47 + 17.0) * 0.62 + vnoise(gq * 1.6 + 5.0) * 0.38, lev = mix(1.0, 0.685, smoothstep(0.3, 1.0, uRainWet));
  pud = smoothstep(lev - 0.012, lev + 0.035, hol - (hG - 0.5) * 0.16 * wG) * (wG * smoothstep(0.1, 0.6, gcore) + wP * 0.85) * (1.0 - smoothstep(0.1, 0.4, uSnowCover)); }`}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(gRough, ' + (bank ? '0.5' : '0.2') + ', gWet * 0.8), 0.05, 1.0);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = gBrass * 0.75;')
        .replace('#include <lights_physical_fragment>', `if (pud > 0.001) {   // flat, dark and shining, with a ring where each drop lands
  vec2 rn = vec2(0.0); float near = (1.0 - smoothstep(5.0, 13.0, length(gto))) * min(1.0, uRainNow * 3.0);
  if (near > 0.01) for (int i = 0; i < 3; i++) { vec2 q = gq / (0.31 - 0.06 * float(i)) + float(i) * 0.37, c = floor(q); float h = hash(c + float(i) * 17.0), tt = uTime * 1.25 + h * 9.0, cy = mod(floor(tt), 97.0), ph = fract(tt);
    vec2 d = q - c - 0.5 - (vec2(hash(c + cy * 0.17), hash(c.yx + cy * 0.31 + 3.0)) - 0.5) * 0.44; float r = length(d), w = r - ph * 0.27; rn += step(hash(c * 1.3 + cy * 0.7), 0.25 + uRainNow) * d / max(r, 1e-3) * cos(w * 62.0) * exp(-w * w * 900.0) * (1.0 - ph) * (1.0 - ph) * 0.42; }
  normal = normalize(mix(normal, normalize((viewMatrix * vec4(rn.x * near, 1.0, rn.y * near, 0.0)).xyz), pud)); diffuseColor.rgb *= mix(1.0, 0.40, pud); roughnessFactor = mix(roughnessFactor, 0.05, pud); }
#include <lights_physical_fragment>`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
${bank ? '' : 'if (pud > 0.001) { vec3 rw = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); rw.y = max(rw.y, 0.01); vec3 rl = uAroundOn > 0.5 ? textureLod(uAround, normalize(vWPos - cameraPosition + rw * 16.0), 0.0).rgb * 1.25 : radiance * mix(vec3(0.25, 0.28, 0.20), vec3(1.8), smoothstep(0.04, 0.30, rw.y)); radiance = mix(radiance, rl, pud); }   // what stands round about, as if it were all some sixteen metres off'}`)
        .replace('#include <normal_fragment_maps>', bank ? '{ vec3 fn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(fn * 1.1 + vec3(gN.x, 0.0, gN.y) * 0.9), 0.0)).xyz); }' : '{ vec3 fn = fieldN(gq); normal = normalize((viewMatrix * vec4(normalize(vec3(gN.x, gN.z + 0.12, gN.y) + vec3(fn.x, 0.0, fn.z) * 1.12), 0.0)).xyz); }');
    },
  });
  const groundMat = make(false), bankMat = make(true); groundMat.envMapIntensity = bankMat.envMapIntensity = 0.55;
  const ground = new THREE.Mesh(groundGeometry(), groundMat); ground.receiveShadow = true; scene.add(ground);

  // Three rings of tufts round the walker (12, 28 and 80 m across), drawn as ONE sward: past two metres they thin out smoothly (as 1/d²)
  // while each blade widens a little (as √d), so there is no ring where one tier hands over to the next. Which tufts are kept is each
  // one's own dice against the density wanted there, and a tuft near its threshold is short, so they grow in as you approach and never pop.
  // Mown grass is too short to see past about 15 m and shrinks into the turf under it, whose colour it shares; meadow grass carries on.
  const n0 = [lite ? 46000 : 150000, lite ? 39000 : 126000, lite ? 38000 : 125000].map(v => Math.round(v * grassScale));
  const K = 0.56, N0 = Math.round(n0[0] * K), N1 = Math.round(n0[1] * K), N2 = Math.round(n0[2] * K), N = N0 + N1 + N2, T0 = 12, T1 = 28, T2 = 80, RHO = [N0 / (T0 * T0), N1 / (T1 * T1), N2 / (T2 * T2)], DREF = 2.4, WS = Math.min(2, Math.max(1, Math.sqrt(580 / RHO[0])));
  const geo = new THREE.InstancedBufferGeometry(), pos = [], idx = [], T = [0, 0.4, 0.74];
  for (let b = 0; b < 3; b++) { const o = b * 7; for (const t of T) pos.push(-0.5, t, b, 0.5, t, b); pos.push(0, 1, b); for (let k = 0; k < 2; k++) { const a = o + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } idx.push(o + 4, o + 5, o + 6); }
  const nv = pos.length / 3; geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(nv * 3).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(nv * 3).fill(1), 3)); geo.setIndex(idx);
  const off = new Float32Array(N * 4), tier = new Float32Array(N); let h = 1969; const rnd = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < N; i++) { off[i * 4] = rnd(); off[i * 4 + 1] = rnd(); off[i * 4 + 2] = rnd(); off[i * 4 + 3] = rnd(); tier[i] = i < N0 ? 0 : i < N0 + N1 ? 1 : 2; }
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); geo.setAttribute('aTier', new THREE.InstancedBufferAttribute(tier, 1)); geo.instanceCount = N;
  U.uCam = U.uCam || { value: new THREE.Vector3() };
  const mat = P.std({ color: 0xffffff, roughness: 0.62, side: THREE.DoubleSide, vertexColors: true }, {
    key: 'grass2', translucent: true, extra: sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aOff; attribute float aTier; uniform vec3 uCam; uniform sampler2D uGroundMask, uOwnMask; uniform vec4 uMeadow[2]; uniform vec3 uSeasonTint;
${FIELD_GLSL}${LAWN_GLSL}`)
        .replace('#include <beginnormal_vertex>', `
float tile = aTier < 0.5 ? ${T0.toFixed(1)} : aTier < 1.5 ? ${T1.toFixed(1)} : ${T2.toFixed(1)};
vec2 gc = uCam.xz, gq = gc + mod(aOff.xy * tile - gc + 0.5 * tile, tile) - 0.5 * tile;
${MASKUV}
float lawn = mout ? 1.0 : texture2D(uGroundMask, muv).r;
float mead = 0.0; for (int i = 0; i < 2; i++) mead = max(mead, 1.0 - smoothstep(uMeadow[i].z - 1.6, uMeadow[i].z, distance(gq, uMeadow[i].xy)));
float gmead0 = mead, gsw = swathF(gq), gfld = fieldF(gq);                    // the garden's own meadows go to straw at the tips; the field stays green
mead = max(mead, gfld * mix(0.06, 0.6 + 0.4 * gnoise(gq * 0.11), gsw));      // the field: mown like the lawn, with swaths of tall meadow
float gwork = workF(gq); mead *= 1.0 - 0.95 * gwork;
vec4 gom = texture2D(uOwnMask, (gq - vec2(${OWNM.x0.toFixed(1)}, ${OWNM.z0.toFixed(1)})) / ${OWNM.s.toFixed(1)}); float gown = gom.r; mead *= 1.0 - gown;
float gd = length(gq - gc);
float want = ${RHO[0].toFixed(2)} * min(1.0, ${(DREF * DREF).toFixed(2)} / (gd * gd));   // tufts per square metre wanted at this distance
float share = aTier < 0.5 ? 1.0 - smoothstep(3.6, 5.6, gd) : aTier < 1.5 ? smoothstep(3.6, 5.6, gd) * (1.0 - smoothstep(10.0, 13.4, gd)) : smoothstep(10.0, 13.4, gd) * (1.0 - smoothstep(27.0, 39.0, gd));
float meadK = smoothstep(0.1, 0.4, mead); want = mix(want, ${RHO[0].toFixed(2)}, meadK);   // tall meadow grass keeps every tuft each ring has: it is seen from far off
float keepP = min(1.0, want / (aTier < 0.5 ? ${RHO[0].toFixed(2)} : aTier < 1.5 ? ${RHO[1].toFixed(2)} : ${RHO[2].toFixed(2)})) * share;
float fade = smoothstep(0.0, 0.3, (keepP - fract(aOff.x * 57.31 + aOff.y * 113.17 + aOff.z * 7.77)) / max(keepP, 1e-3));
fade *= 1.0 - smoothstep(8.0, 16.0, gd) * (1.0 - meadK);                     // mown grass, far off, is the turf's own picture
float bid = position.z, r1 = fract(aOff.z + bid * 0.379), r2 = fract(aOff.w * 7.13 + bid * 0.618), r3 = fract(aOff.z * 91.7 + aOff.w * 37.3 + bid * 0.271), clump = gnoise(gq * 1.6);
float gh = mix(0.030 + 0.030 * r1 + 0.022 * clump, 0.24 + 0.58 * r1, mead) * smoothstep(0.55, 0.85, lawn) * fade * step(length(gq - vec2(0.0, 12.0)), landEdge(gq) - 0.6) * (1.0 - 0.45 * gwork) * (1.0 - 0.7 * gown) * (1.0 - step(0.8, gom.g));   // none in the water; on the banks it grows as anywhere
float gang = r2 * 6.2831; vec2 gside = vec2(cos(gang), sin(gang)), gout = vec2(cos(gang * 3.0 + bid * 2.1), sin(gang * 3.0 + bid * 2.1));
{ vec2 gv = normalize(gq - gc + vec2(1e-4)), gp = vec2(-gv.y, gv.x); gside = normalize(mix(gside, gp * (dot(gside, gp) < 0.0 ? -1.0 : 1.0), smoothstep(2.5, 8.0, gd))); }   // far blades face you
vec2 gface = vec2(-gside.y, gside.x); float stripe = clamp(sin(gq.x * 3.14159 / 1.5) * 5.0, -1.0, 1.0);
vec2 glean = gout * 0.75 + vec2(0.0, -stripe * 0.55 * (1.0 - mead)) + gface * 0.2; float gy = position.y;
vec3 objectNormal = normalize(vec3(gface.x, 0.0, gface.y) * 0.30 + vec3(gside.x, 0.0, gside.y) * position.x * 0.9 + vec3(0.0, 1.0, 0.0) - vec3(glean.x, 0.0, glean.y) * gy * 0.45);`)
        .replace('#include <begin_vertex>', `
float gw = mix(0.0024, 0.0044, r3) * ${WS.toFixed(3)} * (1.0 + mead * 0.5) * mix(min(2.6, sqrt(max(1.0, gd / ${DREF.toFixed(1)}))), min(3.6, pow(max(1.0, gd / ${DREF.toFixed(1)}), 0.7)), meadK) * step(0.004, gh) * (1.0 - 0.35 * gy);
float gbend = (0.35 + 0.55 * r3) * (1.0 + mead * 0.35); vec2 gfoot = gq + gout * (0.006 + 0.014 * r2) * (1.0 + 2.0 * mead);
vec3 transformed = vec3(gfoot.x, fieldH(gq) - gom.b * 1.5 - 0.004 + gy * gh * (1.0 - 0.26 * gbend * gy), gfoot.y);
transformed.xz += gside * position.x * gw * 2.0 + glean * gy * gy * gh * gbend;
float gph = dot(gq, uWindDir) * 0.8 - uTime * 2.2, gwave = 0.55 + 0.3 * sin(gph) + 0.15 * sin(gph * 2.7 + 1.3);
transformed.xz += uWindDir * uWind * (0.6 + 1.4 * uGust) * gwave * (0.25 + mead * 1.3) * 0.6 * gy * gy * gh;
vec3 gbase = vec3(0.026, 0.046, 0.012), gtip = vec3(0.140, 0.222, 0.050) * (0.66 + 0.66 * r1); gtip = mix(gtip, vec3(0.30, 0.25, 0.115) * (0.7 + 0.5 * r1), step(0.93, r2));
gtip = mix(gtip, gtip * vec3(1.16, 1.02, 0.72), step(0.62, r3));
float gsh = mix(pow(gy, 0.7), 0.55 + 0.45 * gy, smoothstep(3.0, 9.0, gd));     // further off the feet are hidden: it sits in the turf's own colour, not as dark flecks on it
vColor = mix(gbase, gtip, gsh) * mix(1.0, 0.42 + 0.58 * gy, mead) * TURF * lawnTone(gq, normalize(gc - gq + 1e-4), (1.0 - mead) * (1.0 - gfld * 0.6)) * uSeasonTint * 1.06;
vColor = mix(vColor, vec3(0.25, 0.215, 0.09) * (0.6 + 0.6 * r1), (gmead0 * 0.42 + max(0.0, mead - gmead0) * (0.1 + 0.3 * gsw * step(0.55, r3))) * gy);   // some of the meadow's blades carry straw-coloured seed heads`)
        .replace('#include <color_vertex>', '');
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');   // a blade is lit as the sward it stands in, whichever side of it you see
    },
  });
  mat.envMapIntensity = 0.5;
  const grass = new THREE.Mesh(geo, mat); grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
  return { ground, groundMat, bankMat, grass };
}
