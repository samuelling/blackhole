// follies.js: the garden's built set pieces. A domed temple closing the long walk to the north; the iron tunnel at the entrance, grown over
// with wisteria; and water falling over a lip of stone.
import * as THREE from 'three';
import { TEMPLE, heightAt } from './field.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3;
const dice = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Round bars and stems along paths, as one mesh: [{ p: [V3...], r: radius or [radius...] }], tapering to nothing where the radius does. */
export function tubes(list, sides = 7) {
  const pos = [], nor = [], idx = [], t = new V3(), n = new V3(), b = new V3(), q = new V3();
  for (const { p, r } of list) { const base = pos.length / 3, m = p.length; n.set(0, 0, 0);
    for (let i = 0; i < m; i++) { t.subVectors(p[Math.min(m - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); if (!i) n.crossVectors(t, Math.abs(t.y) < 0.9 ? q.set(0, 1, 0) : q.set(1, 0, 0)).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
      const R = Array.isArray(r) ? r[Math.min(r.length - 1, Math.round(i / (m - 1) * (r.length - 1)))] : r;
      for (let k = 0; k < sides; k++) { const a = k / sides * TAU, c = Math.cos(a), s = Math.sin(a), x = n.x * c + b.x * s, y = n.y * c + b.y * s, z = n.z * c + b.z * s; pos.push(p[i].x + x * R, p[i].y + y * R, p[i].z + z * R); nor.push(x, y, z); } }
    for (let i = 0; i < m - 1; i++) for (let k = 0; k < sides; k++) { const a = base + i * sides + k, c = base + i * sides + (k + 1) % sides; idx.push(a, c, a + sides, c, c + sides, a + sides); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setIndex(idx); return g; }

// ----------------------------------------------------------------------- the temple
/** parts: the meshes of assets/models/temple.json by name (float geometry). stone: the garden's limestone, for shaded (vertex-coloured) work. */
export function createTemple({ scene, P, parts, stone, metal, block, stars }) {
  if (!parts.temple_stone || !parts.temple_column) return null;
  const G = new THREE.Group(); G.position.set(TEMPLE.x, 0, TEMPLE.z); G.name = 'temple'; scene.add(G);
  const add = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; G.add(o); return o; };
  add(parts.temple_stone, stone); const cols = new THREE.InstancedMesh(parts.temple_column, stone, TEMPLE.columns.length), M = new THREE.Matrix4();
  TEMPLE.columns.forEach((d, i) => { const a = d * Math.PI / 180, x = Math.sin(a) * TEMPLE.rc, z = Math.cos(a) * TEMPLE.rc; cols.setMatrixAt(i, M.makeRotationY(a).setPosition(x, 0, z)); block(TEMPLE.x + x, TEMPLE.z + z, 0.34); });
  cols.castShadow = cols.receiveShadow = true; cols.computeBoundingSphere(); G.add(cols);
  // copper, gone green, with rain streaks down it from the seams
  add(parts.temple_dome, P.std({ color: 0xffffff, roughness: 0.55, metalness: 0.15, vertexColors: true }, { key: 'copper', extra: sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 cp = vWPos.xz - vec2(${TEMPLE.x.toFixed(1)}, ${TEMPLE.z.toFixed(1)}); float ca = atan(cp.x, cp.y), st = vnoise(vec2(ca * 26.0, vWPos.y * 1.3)) * 0.6 + vnoise(vec2(ca * 71.0, vWPos.y * 2.6)) * 0.4, bl = vnoise(cp * 3.1 + vWPos.y);
  vec3 green = mix(vec3(0.115, 0.245, 0.205), vec3(0.235, 0.41, 0.345), st), brown = vec3(0.105, 0.072, 0.048);
  diffuseColor.rgb *= mix(green, brown, smoothstep(0.62, 0.86, st * 0.55 + bl * 0.5) * 0.7); }`); } }));
  // inside, a night sky: every star to magnitude 4.7 from the garden's own catalogue in gold on ultramarine, the pole overhead, the equator and the sun's road drawn through them
  const N = 1024, c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = c.height = e.width = e.height = N; const g = c.getContext('2d'), h = e.getContext('2d');
  const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N * 0.5); gr.addColorStop(0, '#1d3a86'); gr.addColorStop(0.55, '#142a68'); gr.addColorStop(1, '#0b1740'); g.fillStyle = gr; g.fillRect(0, 0, N, N); h.fillStyle = '#000'; h.fillRect(0, 0, N, N);
  const r2 = dice(77); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r2() < 0.5 ? '255,255,255' : '0,0,20'},${0.02 + 0.03 * r2()})`; g.beginPath(); g.arc(r2() * N, r2() * N, 2 + r2() * 16, 0, TAU); g.fill(); }   // plaster, brushed by hand
  const at = (ra, dec) => { const r = (90 - dec) / 118 * N / 2, a = ra * Math.PI / 180; return [N / 2 + Math.sin(a) * r, N / 2 - Math.cos(a) * r]; }, both = f => { for (const q of [g, h]) { q.strokeStyle = q.fillStyle = '#e8bb62'; f(q); } };
  both(q => { q.lineWidth = 1.6; q.globalAlpha = 0.75; q.beginPath(); q.arc(N / 2, N / 2, 90 / 118 * N / 2, 0, TAU); q.stroke(); q.lineWidth = 1.2; q.setLineDash([9, 6]); q.beginPath();
    for (let l = 0; l <= 360; l += 3) { const b = l * Math.PI / 180, ob = 23.44 * Math.PI / 180, dec = Math.asin(Math.sin(ob) * Math.sin(b)) * 180 / Math.PI, ra = Math.atan2(Math.cos(ob) * Math.sin(b), Math.cos(b)) * 180 / Math.PI, [x, y] = at(ra, dec); l ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); q.setLineDash([]); q.globalAlpha = 1;
    q.lineWidth = 5; q.beginPath(); q.arc(N / 2, N / 2, N * 0.494, 0, TAU); q.stroke(); });
  const d = stars ? stars.d : []; for (let i = 0; i < d.length; i += 4) { const mg = d[i + 2]; if (mg > 4.7 || d[i + 1] < -27) continue; const [x, y] = at(d[i], d[i + 1]), r = Math.max(1.0, 6.2 - 1.15 * mg);
    both(q => { q.beginPath(); if (mg < 2.6) { const n = mg < 1.2 ? 8 : mg < 2 ? 6 : 5; for (let k = 0; k < n * 2; k++) { const a = k / n * Math.PI + 0.3, R = k % 2 ? r * 0.42 : r * 1.6; q.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } q.closePath(); } else q.arc(x, y, r * 0.8, 0, TAU); q.fill(); }); }
  const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.flipY = false; return t; };
  const mapT = tex(c, true), gilt = tex(e, false);
  add(parts.temple_vault, P.std({ map: mapT, emissiveMap: gilt, emissive: 0xffc56a, emissiveIntensity: 0.35, roughness: 0.7 }, { key: 'vault' }), false);
  const gold = P.std({ color: 0xf0b95a, roughness: 0.3, metalness: 0.85 }, { key: 'gilt' }); gold.envMapIntensity = 1.6; add(parts.temple_gilt, gold);
  // a star of glass hung on a rod from the middle of it
  { const ico = new THREE.IcosahedronGeometry(0.062, 0).toNonIndexed(), p = ico.attributes.position, pos = [], a = new V3(), b = new V3(), q = new V3(), m = new V3();
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); q.fromBufferAttribute(p, i + 2); m.copy(a).add(b).add(q).normalize().multiplyScalar(i % 6 ? 0.165 : 0.205); for (const [u, v] of [[a, b], [b, q], [q, a]]) pos.push(...u.toArray(), ...v.toArray(), ...m.toArray()); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals();
    const lamp = add(sg, P.std({ color: 0xffe2b0, emissive: new THREE.Color(1, 0.68, 0.36), emissiveIntensity: 2.6, roughness: 0.4 }, { key: 'starlamp' }), false); lamp.position.y = TEMPLE.lamp;
    add(tubes([{ p: [new V3(0, TEMPLE.lamp + 0.1, 0), new V3(0, 4.6, 0)], r: 0.006 }], 6), metal, false); }
  return G; }

// ----------------------------------------------------------------------- things that hang by their top edge
/** kind R: flowers, L: leaves. u: the name in U of a vector: how far in flower, how far in leaf, how far turned. */
function hangMat(P, map, normalMap, u, kind, lite) { const R = kind === 'R';
  return P.std({ map, normalMap, alphaTest: 0.42, alphaToCoverage: !lite, side: THREE.DoubleSide, roughness: R ? 0.62 : 0.5, envMapIntensity: 0.6, color: R ? 0xd8d4dc : 0xffffff }, { key: 'hang' + u + kind, translucent: true, extra: sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 ${u}; varying float vTn;`).replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 ro = instanceMatrix[3].xyz; float rn = fract(sin(dot(ro, vec3(12.9, 78.2, 37.7))) * 43758.5), k = clamp(${u}.${R ? 'x' : 'y'} * 1.5 - rn * 0.5, 0.0, 1.0), dn = -transformed.y;   // each comes and goes a little before or after its neighbours
  vTn = clamp(${u}.z * 1.7 - fract(rn * 7.7) * 0.7, 0.0, 1.0); transformed *= ${R ? 'vec3(smoothstep(0.0, 0.5, k), k, smoothstep(0.0, 0.5, k))' : 'vec3(k)'};
  float sw = sin(uTime * (1.3 + rn) + ro.z * 1.7 + rn * 6.3) * (0.018 + 0.05 * uWind * (0.5 + uGust)); transformed.x += sw * dn * dn; transformed.z += sw * 0.6 * dn * dn * cos(rn * 20.0); }`);
    if (!R) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vTn;`).replace('#include <color_fragment>', `#include <color_fragment>\n{ float wl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, wl * vec3(3.1, 2.25, 0.30), vTn); }`); } }); }
/** A strip hung from y = 0 to -1, w wide, showing u0..u1 of its picture: one for each turn about the vertical; bow: how far it bellies out. */
function card(u0, u1, w, turns, bow) { const pos = [], uv = [], idx = []; for (const t of turns) { const o = pos.length / 3, c = Math.cos(t), s = Math.sin(t); for (let j = 0; j <= 4; j++) for (let i = 0; i <= 2; i++) { const x = (i / 2 - 0.5) * w, y = -j / 4, b = bow * Math.sin(j / 4 * Math.PI * 0.6) - bow * 0.9 * (i - 1) * (i - 1); pos.push(x * c + b * s, y, x * s + b * c); uv.push(u0 + (u1 - u0) * i / 2, 1 - j / 4); } for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const a = o + j * 3 + i; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }

/** Climbing roses. on(points, tint): cover these [place, way out] points; then bake() makes the meshes. season(day of year). */
export function createRoses({ scene, P, U, tex, lite }) {
  if (!tex.rose) return null; const r = dice(808), R = (a, b) => a + (b - a) * r(), uR = U.uRose = U.uRose || { value: new THREE.Vector3(1, 1, 0) };
  const mL = hangMat(P, tex.rose, tex.rose_n, 'uRose', 'L', lite), mF = hangMat(P, tex.rose, tex.rose_n, 'uRose', 'R', lite), gL = card(0, 0.5, 1, [0], 0.10), gF = card(0.5, 1, 1, [0], 0.16), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.rose, alphaTest: 0.42 });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), ux = new V3(), uy = new V3(), uz = new V3(), sc = new V3(), pos = new V3(), c = new THREE.Color(), blooms = [], leaves = [];
  return {
    /** at(): a random [place, way out] on whatever is being covered. */
    on(at, nL, nF, tint) { const k = lite ? 0.5 : 1, lots = [[gL, mL, Math.round(nL * k), false], [gF, mF, Math.round(nF * k), true]];
      for (const [g, m, n, fl] of lots) { const im = new THREE.InstancedMesh(g, m, n);
        for (let i = 0; i < n; i++) { const [p, o] = at(r), s = fl ? R(0.26, 0.40) : R(0.30, 0.50); uz.set(o.x + R(-0.5, 0.5), o.y + R(-0.3, 0.5), o.z + R(-0.5, 0.5)).normalize(); uy.set(R(-0.7, 0.7), fl ? R(0.3, 1) : R(-0.4, 1), R(-0.7, 0.7)); uy.addScaledVector(uz, -uy.dot(uz)).normalize(); ux.crossVectors(uy, uz);
          pos.copy(p).addScaledVector(uz, fl ? R(0.06, 0.15) : R(-0.04, 0.08)).addScaledVector(uy, s * 0.5); im.setMatrixAt(i, M.compose(pos, q.setFromRotationMatrix(M.makeBasis(ux, uy, uz)), sc.setScalar(s))); const j = R(0.86, 1.12); im.setColorAt(i, fl ? c.setRGB(tint[0] * j, tint[1] * j, tint[2] * j) : c.setRGB(0.85 * j, 0.9 * j, 0.8 * j)); }
        im.castShadow = !fl; im.receiveShadow = true; im.customDepthMaterial = depth; im.computeBoundingSphere(); im.boundingSphere.radius += 0.2; scene.add(im); (fl ? blooms : leaves).push(im); } },
    season(d) { const f = Math.max(ss(148, 162, d) * (1 - 0.45 * ss(186, 200, d)) * (1 - ss(268, 292, d)), 0); uR.value.set(f, ss(100, 132, d) * (1 - ss(312, 336, d)), 0.7 * ss(284, 318, d)); for (const m of blooms) m.visible = f > 0.01; for (const m of leaves) m.visible = uR.value.y > 0.01; } }; }

// ----------------------------------------------------------------------- the tunnel
/** Seven iron hoops joined by bars, wisteria trained up every one. T: layout.tunnel. Returns { season(day of year) }. */
export function createTunnel({ scene, P, U, tex, T, metal, bark, lite }) {
  const r = dice(515), R = (a, b) => a + (b - a) * r(), H0 = 1.3, W = T.W, z1 = T.z0 + 0.12, z0 = T.z0 - (T.n - 1) * T.step - 0.12, iron = [];
  const arc = (u, rad = W) => { const L = 2 * H0 + Math.PI * W, s = u * L; if (s < H0) return [-rad, s]; if (s > L - H0) return [rad, L - s]; const a = Math.PI - (s - H0) / W; return [Math.cos(a) * rad, H0 + Math.sin(a) * rad]; };
  for (let i = 0; i < T.n; i++) { const z = T.z0 - i * T.step, pts = []; for (let k = 0; k <= 72; k++) { const [x, y] = arc(k / 72, W + 0.035); pts.push(new V3(x, y - (k === 0 || k === 72 ? 0.2 : 0), z)); } iron.push({ p: pts, r: 0.019 }); }
  for (let k = 0; k <= 12; k++) { const u = 0.075 + 0.85 * k / 12, [x, y] = arc(u, W + 0.035); iron.push({ p: [new V3(x, y, z0), new V3(x, y, z1)], r: k % 3 ? 0.007 : 0.011 }); }
  for (let i = 0; i < T.n - 1; i++) { const za = T.z0 - i * T.step, zb = za - T.step; for (const s of [-1, 1]) for (const [ya, yb] of [[0.12, 1.32], [1.32, 0.12]]) iron.push({ p: [new V3(s * (W + 0.035), ya, za), new V3(s * (W + 0.035), yb, zb)], r: 0.0045 }); }   // wires crossed between the hoops, for the stems to be tied to
  for (const z of [z0, z1]) for (const s of [-1, 1]) { const c = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * TAU * 1.35, q = 0.15 * (1 - 0.8 * k / 26); c.push(new V3(s * (W + 0.035 + 0.17 - Math.cos(a) * q), 1.18 + Math.sin(a) * q, z)); } iron.push({ p: c, r: 0.008 }); }   // a scroll at each corner
  const im = new THREE.Mesh(tubes(iron, 7), metal); im.castShadow = im.receiveShadow = true; scene.add(im);

  // stems: two to a hoop side, wound round it and round each other, feeling their way along the bars at the top
  const stems = []; for (let i = 0; i < T.n; i++) for (const s of [0, 1]) for (let k = 0; k < 2; k++) { const z = T.z0 - i * T.step, ph = R(0, TAU), n = 54, end = R(0.40, 0.49), p = [], rad = [], tw = (k ? 5.5 : 4.2) * (s ? 1 : -1), r0 = k ? 0.020 : 0.034;
      for (let j = 0; j <= n; j++) { const t = j / n, u = t * end, [x, y] = arc(s ? 1 - u : u, W + 0.035), a = ph + t * tw * TAU, q = 0.024 + r0 * 0.9 + 0.05 * Math.exp(-t * 14), dr = Math.cos(a) * q, dz = Math.sin(a) * q * 1.5 + ss(0.72, 1, t) * R(0.0, 0.02) * (j % 3) + (t > 0.6 ? (t - 0.6) * 1.6 * (k ? 1 : -1) * T.step * 0.5 : 0); const [x2, y2] = arc(s ? 1 - u : u, W + 0.035 + dr); p.push(new V3(x2, y2 + (j ? 0 : -0.08), z + dz)); rad.push(r0 * (1 - 0.72 * t) * (1 + 0.5 * Math.exp(-t * 20)) * (1 + 0.10 * Math.sin(j * 1.9 + ph))); }
      stems.push({ p, r: rad }); }
  const sm = new THREE.Mesh(tubes(stems, 8), bark); sm.castShadow = sm.receiveShadow = true; scene.add(sm);

  if (!tex.wisteria) return { season() {} };
  const uW = U.uWist = U.uWist || { value: new THREE.Vector3(1, 1, 0) };                     // how far in flower, how far in leaf, how far turned
  const mats = k => hangMat(P, tex.wisteria, tex.wisteria_n, 'uWist', k, lite);
  const gR = [card(0.5, 0.75, 1 / 3, [0.2, 1.77], 0), card(0.75, 1.0, 1 / 3, [0.9, 2.47], 0)], gL = card(0, 0.5, 2 / 3, [0], 0.16), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new V3(), sc = new V3(), col = new THREE.Color();
  const lots = { R0: [], R1: [], L: [] }, nR = lite ? 260 : 820, nL = lite ? 1100 : 3500;
  for (let i = 0; i < nR; i++) { const a = Math.PI * (0.10 + 0.80 * r()), z = R(z0, z1), L = R(0.30, 0.56) * (0.72 + 0.35 * Math.sin(a)), y = H0 + Math.sin(a) * (W - 0.03); lots['R' + (r() < 0.5 ? 0 : 1)].push([p.set(Math.cos(a) * (W - 0.03), y, z).clone(), new THREE.Quaternion().setFromEuler(e.set(R(-0.10, 0.10), R(0, TAU), R(-0.10, 0.10))), L, (z1 - z) / (z1 - z0)]); }
  const ux = new V3(), uy = new V3(), uz = new V3(); for (let i = 0; i < nL; i++) { const inner = r() < 0.36, u = 0.07 + 0.86 * r(); if (r() > 0.36 + 0.64 * ss(0.20, 0.56, Math.min(u, 1 - u) * 2)) continue;   // thinner toward the ground, so you see out between the stems
    const z = R(z0 - 0.08, z1 + 0.08), [x, y] = arc(u, W + (inner ? R(-0.12, 0.05) : R(0.02, 0.22))), s = inner ? R(0.26, 0.46) : R(0.32, 0.58), h = Math.max(0, y - H0), hl = Math.hypot(x, h) || 1, sd = x < 0 ? -1 : 1, nx = h > 0 ? x / hl : sd, ny = h > 0 ? h / hl : 0;   // (nx, ny): straight out from the arch here
    if (inner) { const a = R(0, TAU); uy.set(R(-0.3, 0.3), 1, R(-0.3, 0.3)).normalize(); uz.set(Math.cos(a), R(-0.2, 0.2), Math.sin(a)); }   // inside, sprays hang free and any way round
    else { uy.set(sd * ny + nx * R(-0.1, 0.25), -Math.abs(nx) + ny * R(-0.1, 0.25) - 0.38, 0).addScaledVector(uz.set(R(-0.4, 0.4), R(-0.2, 0.2), R(-0.85, 0.85)), 1).negate().normalize();   // over the iron they lie down along the arch from where they are tied, and hang at the tip
      uz.set(nx + R(-0.6, 0.6), ny + R(-0.2, 0.5), R(-0.7, 0.7)); }
    uz.addScaledVector(uy, -uz.dot(uy)).normalize(); ux.crossVectors(uy, uz); M.makeBasis(ux, uy, uz); lots.L.push([new V3(x, y, z), new THREE.Quaternion().setFromRotationMatrix(M), s, inner ? R(-0.75, 0.25) : r()]); }
  const put = (g, mat, L, tint, cast) => { const im2 = new THREE.InstancedMesh(g, mat, L.length); L.forEach(([a, b, s, t], i) => { im2.setMatrixAt(i, M.compose(a, b, sc.setScalar(s))); im2.setColorAt(i, tint(t, col)); }); im2.castShadow = cast; im2.receiveShadow = true; im2.computeBoundingSphere(); im2.boundingSphere.radius += 0.3; scene.add(im2);
    if (cast) im2.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.wisteria, alphaTest: 0.42 }); return im2; };
  const mR = mats('R'), mL = mats('L'), racemeTint = (t, c) => { const w = 1 - ss(0.0, 0.45, t), v = ss(0.55, 1, t), j = 0.9 + 0.25 * r(); return c.setRGB((1.05 + 0.75 * w - 0.12 * v) * j, (1.0 + 1.0 * w - 0.06 * v) * j, (1.0 + 0.12 * w + 0.14 * v) * j); };   // palest at the gate, deepest at the far end
  const meshes = [put(gR[0], mR, lots.R0, racemeTint, false), put(gR[1], mR, lots.R1, racemeTint, false), put(gL, mL, lots.L, (t, c) => c.setRGB(0.56 + 0.26 * t, 0.78 + 0.32 * t, 0.86 + 0.3 * t), true)];
  return { season(d) { const f = Math.max(ss(140, 156, d) * (1 - ss(186, 204, d)), 0.4 * ss(214, 224, d) * (1 - ss(238, 252, d))); uW.value.set(f, ss(112, 146, d) * (1 - ss(300, 322, d)), ss(272, 302, d)); meshes[0].visible = meshes[1].visible = f > 0.01; meshes[2].visible = uW.value.y > 0.01; } }; }

// ----------------------------------------------------------------------- falling water
/** A sheet of water over a lip: threads that thicken, part and break as they fall. uv: x round the lip (in turns of a whole number), y down. */
export function fallMaterial(U, COMMON) {
  return new THREE.ShaderMaterial({ uniforms: Object.assign({}, U), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vW; varying vec3 vN; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: COMMON + `uniform vec3 uKeyCol; uniform vec3 uKeyDir; uniform float uExhibit; varying vec2 vUv; varying vec3 vW; varying vec3 vN;
float wn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, per), b = mod(i.x + 1.0, per); return mix(mix(hash(vec2(a, i.y)), hash(vec2(b, i.y)), f.x), mix(hash(vec2(a, i.y + 1.0)), hash(vec2(b, i.y + 1.0)), f.x), f.y); }
void main(){
  float d = max(vUv.y, 0.0), x = vUv.x, v = sqrt(0.30 + 19.6 * d), tau = (v - 0.55) / 9.8, s = tau - mod(uTime, 512.0);   // metres fallen (never below nothing: at an edge a smoothed picture reads a hair past it); how fast, after how long; and so when this water left the lip
  // where the sheet is thick or thin is settled at the lip, and each part keeps it as it falls: so the pattern is laid out by the time of leaving, and is drawn out as the water gathers speed
  float wob = (wn(vec2(x * 5.0, s * 1.6), 20.0) - 0.5) * 0.09 * smoothstep(0.0, 0.6, d);
  vec2 pa = vec2((x + wob) * 21.0, s * 2.1), pb = vec2((x + wob * 0.6) * 62.0, s * 4.6), pc = vec2((x + wob * 0.3) * 168.0, s * 21.0);
  float fx = fwidth(vUv.x), fs = fwidth(vUv.y) / v, ka = 1.0 - smoothstep(0.014, 0.05, fx), kb = 1.0 - smoothstep(0.005, 0.017, fx), kc = (1.0 - smoothstep(0.002, 0.006, fx)) * (1.0 - smoothstep(0.012, 0.04, fs));   // threads too fine for a pixel are averaged, not sparkled
  float a = mix(0.5, wn(pa, 84.0), ka), b = mix(0.5, wn(pb, 248.0), kb), c = mix(0.5, wn(pc, 672.0), kc), b2 = mix(0.5, wn(pb + vec2(0.35, 0.0), 248.0), kb);
  float tear = smoothstep(0.10, 1.05, d), th = a * 0.50 + b * 0.36 + c * 0.14, cut = mix(0.20, 0.53, tear), soft = mix(0.5, 0.20, kb * (0.4 + 0.6 * tear));      // whole at the lip; torn into threads further down
  float k = smoothstep(cut - (soft - 0.20) * 0.5, cut + soft, th); k *= mix(1.0, 0.45 + 0.55 * smoothstep(0.30, 0.62, c), tear * kc);                                   // and the threads into beads
  float lip = 1.0 - smoothstep(0.0, 0.16, d);
  vec3 Nf = normalize(vN), Tn = normalize(vec3(-Nf.z, 0.0, Nf.x) + 1e-5), V = normalize(cameraPosition - vW), N = normalize(Nf + Tn * (b2 - b) * 3.2 + vec3(0.0, (a - 0.5) * 0.35, 0.0)); if (dot(N, V) < 0.0) N = -N; vec3 H = normalize(uKeyDir + V);
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 4.0), Ld = drainAt(vW);
  vec3 lit = uAmb * 1.7 + uKeyCol * (0.17 + 0.16 * max(dot(N, uKeyDir), 0.0) + 0.55 * pow(max(dot(-V, uKeyDir), 0.0), 4.0)) + (exhAt(vW, vec3(0.0, 1.0, 0.0)) + exhAt(vW, -V)) * uExhibit * uLightGain * 0.6;   // brightest looking through it at the sun
  vec3 col = mix(vec3(0.66, 0.80, 0.86), vec3(0.90, 0.95, 0.98), tear) * lit * (0.7 + 0.6 * b) + uKeyCol * pow(max(dot(N, H), 0.0), 90.0) * 1.6;
  float al = clamp(k * mix(0.16, 0.44, tear) + fr * 0.30 * k + lip * 0.10, 0.0, 0.8);
  col = gshift(col * mix(1.0, Ld, 0.9), vW); gl_FragColor = vec4(mix(uFogColor, col, fogF(distance(cameraPosition, vW))), al); }` }); }
export { heightAt };
