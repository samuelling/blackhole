// glow.js: the light that spills round bright things, in an eye or in a lens. Each size of halo is made from the one before: the picture is
// halved seven times over (thirteen taps a pixel, so nothing twinkles), then built back up, every size laid softly on the next. A small lamp
// gets a round glow with a long faint tail, where a stack of short blurs would put a box round it.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Glow extends Pass {
  constructor(strength = 0.7, radius = 0.5, threshold = 0.7, levels = 7) {
    super(); this.strength = strength; this.radius = radius; this.threshold = threshold; this.levels = levels; this.needsSwap = false;
    this.resolution = new THREE.Vector2(); this.rts = []; this._clear = new THREE.Color();
    const mat = (uniforms, fragmentShader, more = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, ...more });
    this.down = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, th: { value: 0 } }, /* glsl */`
uniform sampler2D t; uniform vec2 px; uniform float first, th; varying vec2 vUv;
vec3 s(float x, float y){ vec3 c = min(texture2D(t, vUv + vec2(x, y) * px).rgb, vec3(60.0)); return c; }
float w(vec3 c){ return first > 0.5 ? 1.0 / (1.0 + 0.12 * max(c.r, max(c.g, c.b))) : 1.0; }          // the first halving leans on the dimmer taps, so a light smaller than a pixel does not flicker
void main(){
  vec3 a = s(-2.0, 2.0), b = s(0.0, 2.0), c = s(2.0, 2.0), d = s(-2.0, 0.0), e = s(0.0, 0.0), f = s(2.0, 0.0), g = s(-2.0, -2.0), h = s(0.0, -2.0), i = s(2.0, -2.0);
  vec3 j = s(-1.0, 1.0), k = s(1.0, 1.0), l = s(-1.0, -1.0), m = s(1.0, -1.0);
  vec3 q0 = (j + k + l + m) * 0.25, q1 = (a + b + d + e) * 0.25, q2 = (b + c + e + f) * 0.25, q3 = (d + e + g + h) * 0.25, q4 = (e + f + h + i) * 0.25;
  float w0 = 0.5 * w(q0), w1 = 0.125 * w(q1), w2 = 0.125 * w(q2), w3 = 0.125 * w(q3), w4 = 0.125 * w(q4);
  vec3 o = (q0 * w0 + q1 * w1 + q2 * w2 + q3 * w3 + q4 * w4) / (w0 + w1 + w2 + w3 + w4);
  if (first > 0.5) { float v = max(o.r, max(o.g, o.b)); o *= smoothstep(th * 0.55, th * 2.2, v); }
  gl_FragColor = vec4(max(o, vec3(0.0)), 1.0);
}`);
    const upFS = /* glsl */`
uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
void main(){ vec4 o = px.xyxy * vec4(1.0, 1.0, -1.0, 0.0); vec3 c = texture2D(t, vUv).rgb * 4.0;
  c += texture2D(t, vUv - o.xy).rgb + texture2D(t, vUv - o.zy).rgb + texture2D(t, vUv + o.zy).rgb + texture2D(t, vUv + o.xy).rgb;
  c += (texture2D(t, vUv - o.wy).rgb + texture2D(t, vUv + o.wy).rgb + texture2D(t, vUv - o.xw).rgb + texture2D(t, vUv + o.xw).rgb) * 2.0;
  gl_FragColor = vec4(c / 16.0 * k, 0.0); }`, add = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true };   // added to the colour; what the alpha says is left alone
    this.up = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, upFS, add);
    this.fsq = new FullScreenQuad(null);
  }
  dispose() { for (const r of this.rts) r.dispose(); this.rts = []; this.down.dispose(); this.up.dispose(); this.fsq.dispose(); }
  setSize(w, h) {
    for (const r of this.rts) r.dispose(); this.rts = [];
    for (let i = 0; i < this.levels; i++) { w = Math.max(1, Math.round(w / 2)); h = Math.max(1, Math.round(h / 2)); if (Math.min(w, h) < 4) break;
      const r = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); r.texture.name = 'glow ' + i; this.rts.push(r); }
  }
  render(renderer, writeBuffer, readBuffer) {
    const R = this.rts, n = R.length, auto = renderer.autoClear; if (!n || this.strength <= 0) return;
    renderer.autoClear = false; const D = this.down.uniforms, P = this.up.uniforms;
    this.fsq.material = this.down; let src = readBuffer;
    for (let i = 0; i < n; i++) { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.first.value = i === 0 ? 1 : 0; D.th.value = this.threshold; renderer.setRenderTarget(R[i]); this.fsq.render(renderer); src = R[i]; }
    this.fsq.material = this.up; const s = 0.7 + 0.5 * this.radius; let sum = 1, w = 1; for (let i = 1; i < n; i++) { w *= s; sum += w; }   // how much of each wider halo goes under the one before
    for (let i = n - 2; i >= 0; i--) { P.t.value = R[i + 1].texture; P.px.value.set(1 / R[i + 1].width, 1 / R[i + 1].height); P.k.value = s; renderer.setRenderTarget(R[i]); this.fsq.render(renderer); }
    P.t.value = R[0].texture; P.px.value.set(1 / R[0].width, 1 / R[0].height); P.k.value = this.strength * 1.6 / sum;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer); this.fsq.render(renderer); renderer.autoClear = auto;
  }
}
