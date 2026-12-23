// glass.js: the globes on the lawn, and tucked into the borders. Solid balls of blown glass: each one holds the garden upside down, bent twice on
// its way through, tinted by the colour of the metal it was gathered from; ribbons, chips or wound threads in its wall; a lamp at the heart for the
// night; and by day a bright knot of coloured light in the middle of its shadow, where the ball brings the sun to a focus.
//
// What they show is the garden itself, seen from the middle of the lawn: six small pictures, taken when you first come near and then renewed one at
// a time, slowly, so the glass keeps up with the hour.
import * as THREE from 'three';
import { heightAt } from './field.js';

export function createGlobes({ globes, U, COMMON, sun, centre, lite = false }) {
  const n = globes.length, rt = lite ? null : new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(0.25, 600, rt || new THREE.WebGLCubeRenderTarget(4)); cam.position.copy(centre);
  const uGlass = { value: rt ? rt.texture : null }, uOn = { value: 0 };
  // a ball with the seal on top where the pipe came away
  const geo = new THREE.SphereGeometry(1, lite ? 36 : 72, lite ? 24 : 48); { const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.acos(Math.min(1, v.y)); v.multiplyScalar(1 + 0.045 * Math.exp(-((a / 0.16) ** 4)) - 0.018 * Math.exp(-(((a - 0.23) / 0.07) ** 2))); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals();
    const nr = geo.attributes.normal, W = lite ? 37 : 73; for (let k = 0; k < p.count; k += W) { for (const [a, b] of [[k, k + W - 1]]) { v.fromBufferAttribute(nr, a).add(new THREE.Vector3().fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); } } }   // (the seam's two sides share a normal)
  const id = new Float32Array(n); globes.forEach((g, i) => { id[i] = Math.abs(Math.sin(g.x * 12.9 + g.z * 78.2) * 437.5) % 1; }); geo.setAttribute('aId', new THREE.InstancedBufferAttribute(id, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, tGlass: uGlass, uGlassOn: uOn },
    vertexShader: /* glsl */`
  attribute float aId; varying vec3 vW; varying vec3 vN; flat varying vec3 vC; flat varying vec4 vS; flat varying float vId;
  void main(){
    mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(m) * normal);
    vS = vec4((m * vec4(0.0, 0.0, 0.0, 1.0)).xyz, length(m[0].xyz)); vC = instanceColor; vId = aId; gl_Position = projectionMatrix * viewMatrix * w;
  }`,
    fragmentShader: COMMON + /* glsl */`
  varying vec3 vW; varying vec3 vN; flat varying vec3 vC; flat varying vec4 vS; flat varying float vId;
  uniform samplerCube tGlass; uniform float uGlassOn, uDay; uniform vec3 uKeyDir, uKeyCol;
  float nz(vec3 p){ return 0.5 * vnoise(p.xy + p.z * 1.7) + 0.5 * vnoise(p.yz * 1.1 - p.x * 1.3 + 5.0); }
  vec3 plain(vec3 d){ vec3 sky = mix(uFogColor * 1.25, uAmb * 2.6 + vec3(0.02, 0.03, 0.06) * (1.0 - uDay), smoothstep(-0.05, 0.6, d.y)), gnd = (uAmb * 1.5 + uSun * 0.5) * vec3(0.10, 0.15, 0.06); return mix(gnd, sky, smoothstep(-0.10, 0.06, d.y)); }   // until the pictures have come
  vec3 round_(vec3 d){ return uGlassOn > 0.5 ? min(textureCube(tGlass, d).rgb, vec3(9.0)) : plain(d); }
  vec3 dim(vec3 d){ return uGlassOn > 0.5 ? textureLod(tGlass, d, 6.0).rgb : plain(d); }                                // the light that falls on a wall facing d
  // what is worked into the wall at q (a point on the ball): its colour, and how much of it
  vec4 wall(vec3 q, vec3 hue, float px){
    float a = atan(q.z, q.x), h = q.y, kind = fract(vId * 7.13); vec3 c2 = mix(hue.gbr * 0.7 + 0.3, vec3(1.0, 0.95, 0.86), 0.35 + 0.65 * fract(vId * 3.7));
    if (kind < 0.46) {                                                             // ribbons, drawn up and twisted as the ball was turned
      float tw = a + h * (1.5 + 1.6 * fract(vId * 5.1)) + 0.6 * nz(q * 1.9 + vId * 9.0), m = 4.0 + floor(fract(vId * 11.3) * 4.0), b = 0.5 + 0.5 * sin(tw * m), f = 0.5 + 0.5 * sin(tw * m * 6.0 + 1.0);
      return vec4(c2, (smoothstep(0.62, 0.93, b) * 0.85 + smoothstep(0.6, 0.95, f) * 0.3 * (1.0 - b) * smoothstep(0.05, 0.015, px)) * smoothstep(1.0, 0.82, abs(h)));
    }
    if (kind < 0.74) {                                                             // rolled in chips of glass and flecks of gold leaf: a few large, many small, none of them round
      vec4 o = vec4(0.0); vec3 w = q + 0.05 * (vec3(nz(q * 9.0 + vId), nz(q.yzx * 9.0 + 3.0), nz(q.zxy * 9.0 + 7.0)) - 0.5);
      for (int l = 0; l < 2; l++) { float f = l == 0 ? 9.0 : 19.0; vec3 g = w * f + vId * 13.0 + float(l) * 5.0, i = floor(g), r = fract(g) - 0.5; float h1 = hash(i.xy + i.z * 17.3), h2 = hash(i.yz * 1.3 + i.x * 7.1);
        r -= (vec3(h1, h2, fract(h1 * 31.7)) - 0.5) * 0.4; float sz = 0.10 + 0.22 * h2 * h2 * h2, e = max(px * f, 0.03), k = smoothstep(sz + e, sz - e, length(r * vec3(1.0 + h1, 1.0, 1.6 - h1))) * step(0.52, fract(h1 * 7.7));
        o = mix(o, vec4(h2 > 0.6 ? vec3(1.0, 0.72, 0.26) : c2, 0.92), k); }
      return o;
    }
    float y = h * 10.0 + 0.3 * sin(a * 3.0 + vId * 6.0) + a / 6.2831853, k = smoothstep(0.30, 0.44, abs(fract(y) - 0.5));   // a thread wound round and round, up to the seal
    return vec4(c2, k * 0.7 * smoothstep(-0.55, 0.5, h) * smoothstep(0.07, 0.02, px));
  }
  void main(){
    vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float nv = clamp(dot(N, V), 0.0, 1.0), px = length(fwidth(vW)) / vS.w;
    float L = drainAt(vS.xyz + vec3(0.0, 0.3, 0.0)), pulse = 0.9 + 0.1 * sin(uTime * 0.9 + vS.x * 0.7 + vS.z * 0.3), lamp = L * pulse * uLightGain * mix(1.0, 0.16, uDay);
    vec3 hue = vC / max(max(vC.r, max(vC.g, vC.b)), 1e-3); hue = mix(vec3(dot(hue, vec3(0.333))), hue, 1.25); hue = clamp(hue, 0.02, 1.0);
    // in through the front, across, and out at the back
    vec3 T = refract(-V, N, 1.0 / 1.46); float cT = max(dot(-N, T), 0.05), chord = 2.0 * cT; vec3 B = normalize(N + T * chord), O = refract(T, -B, 1.46); if (dot(O, O) < 0.5) O = reflect(T, -B);
    float miss = sqrt(max(1.0 - cT * cT, 0.0)), F = 0.04 + 0.96 * pow(1.0 - nv, 5.0);      // how far from the heart the ray passes, in radii; how much is turned back at the surface
    vec3 tint = pow(mix(vec3(0.97), hue, 0.62), vec3(0.72 * chord));                      // the longer the way through, the deeper the colour
    vec3 thru = round_(O) * tint * 0.94;
    vec4 wf = wall(N, hue, px), wb = wall(B, hue, px * 2.0); float clear_ = smoothstep(0.62, 0.40, min(hue.r, min(hue.g, hue.b))); wf.a *= clear_; wb.a *= clear_;   // the pale ones are plain crystal: nothing in them but the garden
    vec3 dF = dim(N) * 1.1 + uKeyCol * L * 0.32 * max(dot(N, uKeyDir), 0.0), dB = dim(-B) * 0.9 + uKeyCol * L * 0.22 * max(dot(-B, uKeyDir), 0.0);
    // the lamp: a bright grain at the heart, a bloom of light in the glass round it, and the walls lit from inside
    float ms = sqrt(miss * miss + 0.006), air = 2.0 / ms * atan(cT / ms);                  // light scattered along the way, from a lamp at the middle: how much, for a ray that passes it at this distance
    vec3 heart = mix(hue, vec3(1.0, 0.96, 0.9), 0.75) * exp(-miss * miss * 260.0) * 7.0 + mix(hue, vec3(1.0), 0.12) * air * 0.030 + hue * hue * 0.035;
    vec3 col = mix(thru, wb.rgb * (dB + lamp * 0.34) * tint, wb.a) + heart * lamp;
    col = mix(col, wf.rgb * (dF + lamp * 0.26 * (0.35 + 0.65 * nv)), wf.a * 0.85);
    // the sun: in the front of the ball, and again from the back of it, where the glass has pulled its colours apart
    vec3 H = normalize(uKeyDir + V), back = vec3(0.0); float sun = pow(max(dot(N, H), 0.0), 1400.0) * 34.0;
    for (int k = 0; k < 3; k++) { float ri = 1.435 + 0.025 * float(k); vec3 t1 = refract(-V, N, 1.0 / ri); float c1 = 2.0 * max(dot(-N, t1), 0.0); vec3 b1 = normalize(N + t1 * c1), t2 = reflect(t1, -b1), e2 = normalize(b1 + t2 * c1), o2 = refract(t2, -e2, ri);
      float s = pow(max(dot(o2, uKeyDir), 0.0), 260.0) * 2.2; if (k == 0) back.r = s; else if (k == 1) back.g = s; else back.b = s; }
    vec3 refl = round_(reflect(-V, N)) + uKeyCol * L * sun;
    col = mix(col, refl, F) + uKeyCol * L * back * tint * (1.0 - F) * uDay + uKeyCol * L * sun * 0.03;
    gl_FragColor = vec4(mix(uFogColor, gshift(col, vW), fogF(distance(cameraPosition, vW))), 1.0);
  }` });
  const mesh = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  globes.forEach((g, i) => { e.set((id[i] - 0.5) * 0.5, id[i] * 40, (id[i] * 7 % 1 - 0.5) * 0.5); m.compose(new THREE.Vector3(g.x, heightAt(g.x, g.z) + g.y, g.z), q.setFromEuler(e), new THREE.Vector3(g.r, g.r, g.r)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, col.setRGB(...g.c)); });
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.name = 'globes';

  // the knot of light in each one's shadow. A ball of glass gathers the sun to a point about 1.6 radii behind its middle; the lawn cuts that cone
  // nearer or farther along as the sun climbs and sinks. Only where the ball itself stands in the sun (its own shadow map says).
  const quad = new THREE.PlaneGeometry(2, 2); quad.setAttribute('aId', new THREE.InstancedBufferAttribute(id, 1));
  const uSh = { t: { value: null }, m: { value: sun.shadow.matrix } };
  const spots = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { ...U, tSh: uSh.t, mSh: uSh.m },
    vertexShader: /* glsl */`
#include <packing>
  uniform vec3 uKeyDir; uniform sampler2D tSh; uniform mat4 mSh; varying vec2 vQ; varying vec3 vW; flat varying vec3 vC; flat varying vec2 vF;
  float lit(vec3 p){ vec4 s = mSh * vec4(p, 1.0); s.xyz /= s.w; if (abs(s.x - 0.5) > 0.49 || abs(s.y - 0.5) > 0.49) return 1.0; return step(s.z - 0.0015, unpackRGBAToDepth(textureLod(tSh, s.xy, 0.0))); }
  void main(){
    vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float R = length(instanceMatrix[0].xyz), el = max(uKeyDir.y, 0.16), h = R * 0.92; vec2 along = normalize(uKeyDir.xz + 1e-5), across = vec2(-along.y, along.x);
    vec2 ctr = c.xz - uKeyDir.xz / el * h; vQ = position.xy * 1.1; vec2 g = ctr + (along * vQ.x / el + across * vQ.y) * R; vW = vec3(g.x, c.y - h + 0.035, g.y);
    vec3 up = c.xyz + uKeyDir * R * 1.4, s1 = vec3(across.x, 0.0, across.y) * R * 0.55, s2 = normalize(cross(uKeyDir, s1)) * R * 0.55; float l = (lit(up) + lit(up + s1) + lit(up - s1) + lit(up + s2) + lit(up - s2)) * 0.2;
    vF = vec2(clamp(abs(1.0 - h / el / R / 1.61), 0.10, 1.0), l * smoothstep(0.16, 0.34, uKeyDir.y)); vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  }`,
    fragmentShader: COMMON + /* glsl */`
  uniform vec3 uKeyDir, uKeyCol; uniform float uDay; varying vec2 vQ; varying vec3 vW; flat varying vec3 vC; flat varying vec2 vF;
  void main(){ float r = length(vQ), s = vF.x; vec3 hue = vC / max(max(vC.r, max(vC.g, vC.b)), 1e-3);
    vec3 k = vec3(exp(-pow(r / (s * 1.06), 2.0) * 1.6), exp(-pow(r / s, 2.0) * 1.6), exp(-pow(r / (s * 0.94), 2.0) * 1.6)) * min(0.42 / (s * s), 7.0);       // the focus (each colour's a little apart)
    k += 0.35 * exp(-pow((r - s * 1.35) / (0.10 + 0.12 * s), 2.0)) + 0.10 * smoothstep(1.0, 0.2, r);                                                        // the bright fold round it, and what leaks through the rest
    gl_FragColor = vec4(uKeyCol * uKeyDir.y * (hue * 0.85 + 0.1) * k * vec3(0.085, 0.10, 0.05) * vF.y * smoothstep(1.08, 0.9, r) * uDay * drainAt(vW) * fogF(distance(cameraPosition, vW)), 1.0); }` }), n);
  globes.forEach((g, i) => { mesh.getMatrixAt(i, m); spots.setMatrixAt(i, m); spots.setColorAt(i, col.setRGB(...g.c)); }); spots.frustumCulled = false; spots.renderOrder = 1; spots.name = 'globe light';

  // the pictures: which face next, and when. probe(cam, rt, face) is main.js's (it hides what should not be seen from there)
  let face = 0, wait = 0, taken = 0, dayAt = -9, hurry = 0;
  const near = p => { let d = 1e9; for (const g of globes) d = Math.min(d, Math.hypot(g.x - p.x, g.z - p.z)); return d; };
  return { mesh, spots, cam, rt, get ready() { return taken >= 6; },
    update(eye, probe, out, now) {
      uSh.t.value = sun.shadow.map ? sun.shadow.map.texture : null; spots.visible = !!uSh.t.value && U.uDay.value > 0.02 && out < 0.5;
      if (!rt || out > 0.5) return; if (!now) { if (taken >= 6 && --wait > 0) return; if (taken >= 6 && near(eye) > 34) { wait = 30; return; } }
      const k = U.uDay.value + U.uSunDir.value.y; if (Math.abs(k - dayAt) > 0.05) { dayAt = k; hurry = 6; }
      mesh.visible = spots.visible = false; probe(cam, rt, face); mesh.visible = true; spots.visible = !!uSh.t.value && U.uDay.value > 0.02; face = (face + 1) % 6; taken++; if (taken >= 6) uOn.value = 1; if (hurry > 0) hurry--; wait = hurry > 0 ? 4 : 70;
    } };
}
