// finish.js: the last things done to the picture, and to its shadows.
import * as THREE from 'three';

// The tone curve is AgX (Troy Sobotka's; this is Benjamin Wrensch's fit of it), which lets a coloured light that is too bright to show go
// pale instead of clipping to a flat neon patch, the way film does. Then a look: a little more contrast and colour, warm lights over cool shade.
export const FINISH_GLSL = /* glsl */`
vec3 agxCurve(vec3 x){ vec3 x2 = x*x, x4 = x2*x2; return 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + 0.4298*x2 + 0.1191*x - 0.00232; }
vec3 finish(vec3 c, float ex, vec3 look){          // look: contrast (power), saturation, warmth
  c = max(c * ex, vec3(1e-10));
  c = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104) * c;
  c = agxCurve(clamp((log2(c) + 12.47393) / 16.5, 0.0, 1.0));
  c = pow(max(c, vec3(0.0)), vec3(look.x)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = l + look.y * (c - l);
  c *= mix(vec3(1.0) + look.z * vec3(-0.05, -0.005, 0.07), vec3(1.0) + look.z * vec3(0.045, 0.0, -0.05), smoothstep(0.12, 0.75, l));
  c = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116) * c;
  return clamp(c, 0.0, 1.0); }                      // ready for the screen (the curve's output is already display-coded)
`;

/** Shadows that harden toward what casts them: a few taps find how far in front the blockers stand, and that sets how wide the edge is.
 *  A light's shadow.radius is the tangent of its half-width in the sky (the sun a pinpoint, the nebula broad). depth, width: the shadow
 *  camera's, in metres. Replaces three's PCFSoft filter for every material; call before any is compiled. */
export function softShadows(depth, width) {
  let s = THREE.ShaderChunk.shadowmap_pars_fragment;
  const a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', s.indexOf('float getShadow(')), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  if (a < 0 || b < 0) { console.warn('[garden] the shadow filter could not be fitted; three\'s own is used'); return false; }
  s = s.slice(0, a) + /* glsl */`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      float ang0 = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), nb = 0.0, zb = 0.0;
      float maxR = clamp(shadowRadius * 8.0, 0.03, 0.5) / ${width.toFixed(1)};
      for (int i = 0; i < 8; i++) { float a = ang0 + float(i) * 2.3999632; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 8.0) * maxR;
        float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + o)), zr = shadowCoord.z + dot(o, slopeUV); if (z < zr) { zb += zr - z; nb += 1.0; } }
      if (nb > 0.5) {
        float pen = clamp(zb / nb * ${depth.toFixed(1)} * shadowRadius / ${width.toFixed(1)}, 1.1 / shadowMapSize.x, maxR); shadow = 0.0;
        for (int i = 0; i < 14; i++) { float a = ang0 + float(i) * 2.3999632; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 14.0) * pen;
          shadow += texture2DCompare(shadowMap, shadowCoord.xy + o, shadowCoord.z + dot(o, slopeUV)); }
        shadow /= 14.0; }
    ` + s.slice(b);
  // how the receiver slopes in the shadow map, so a wide search does not find the ground shadowing itself
  s = s.replace('shadowCoord.z += shadowBias;', `shadowCoord.z += shadowBias;
    vec3 sdx = dFdx(shadowCoord.xyz), sdy = dFdy(shadowCoord.xyz); float sdet = sdx.x * sdy.y - sdx.y * sdy.x;
    vec2 slopeUV = abs(sdet) < 1e-14 ? vec2(0.0) : clamp(vec2(sdy.y * sdx.z - sdx.y * sdy.z, sdx.x * sdy.z - sdy.x * sdx.z) / sdet, vec2(-1.2), vec2(1.2));
    shadowCoord.z -= min((abs(slopeUV.x) + abs(slopeUV.y)) * 1.1 / shadowMapSize.x, 0.0006);   // a texel of the map is flat where the surface is not: allow for just that much, and a shadow can start where the thing stands
    #ifdef TRANSLUCENT
      shadowCoord.z -= 0.00016;   // a leaf is lit by a rounder normal than its own and would shade itself: it gets five centimetres more
    #endif`);
  THREE.ShaderChunk.shadowmap_pars_fragment = 'float gShade = 1.0;   // how much of the light that casts shadows reaches this point (for what else wants to know: light through leaves)\n' + s;
  const lf = THREE.ShaderChunk.lights_fragment_begin, line = /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/;
  if (line.test(lf)) THREE.ShaderChunk.lights_fragment_begin = lf.replace(line, 'gShade = $1; directLight.color *= gShade;');
  return true;
}
