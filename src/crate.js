// crate.js: a wooden arms crate, as they are really made: boards nailed to battens, straps of black iron over the corners, rope for handles, and what is
// in it stencilled on the side. The boards wear the footbridges' weathered oak (tools/blender/build_bridge.py), under a wash of the crate's own colour.
import * as THREE from 'three';

/** o: { std (the garden's material maker), wood: { map, nmap }, color, name, W, D, H } -> a Group standing on y = 0 */
export function crateModel(o) {
  const { std, wood, W = 1.25, D = 0.62, H = 0.42 } = o, g = new THREE.Group(), T = 0.022, pos = [], nor = [], uv = [], idx = []; let n = 0;
  const strip = () => { const k = n++ % 6; return [k * 0.0676 + 0.004, k * 0.0676 + 0.060, ((n * 0.37) % 1) * 0.25]; };   // one of the atlas's boards, and how far along it to start
  // a board: its middle, half its length along x (or z, or y), its half width and half thickness across
  const board = (c, L, w, t, len, wide) => { const ax = new THREE.Vector3().setComponent(len, 1), ay = new THREE.Vector3().setComponent(wide, 1), az = new THREE.Vector3().crossVectors(ax, ay), [u0, u1, v0] = strip(), C = new THREE.Vector3(...c), p = new THREE.Vector3();
    const face = (a, b, d, la, lb, ld, um) => { for (const s of [-1, 1]) { const base = pos.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.copy(C).addScaledVector(a, i * la).addScaledVector(b, j * lb).addScaledVector(d, s * ld); pos.push(p.x, p.y, p.z); nor.push(d.x * s, d.y * s, d.z * s); uv.push(...um(i, j)); }
      const A = new THREE.Vector3().crossVectors(a, b).dot(d) * s > 0; idx.push(...(A ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(q => base + q)); } };
    const along = i => v0 + (i * 0.5 + 0.5) * Math.min(0.2, L * 2 * 0.156);
    face(ax, ay, az, L, w, t, (i, j) => [u0 + (j * 0.5 + 0.5) * (u1 - u0), along(i)]); face(ax, az, ay, L, t, w, (i, j) => [u0 + 0.01 + (j * 0.5 + 0.5) * 0.008, along(i)]); face(ay, az, ax, w, t, L, (i, j) => [0.645 + (i * 0.5 + 0.5) * 0.06, 0.004 + (j * 0.5 + 0.5) * 0.02]); };
  const y0 = 0.05, h2 = (H - y0) / 2;
  for (const s of [-1, 1]) board([0, 0.025, s * D * 0.3], D / 2 + 0.03 > 0 ? W / 2 - 0.05 : 0, 0.03, 0.025, 0, 2);                                       // skids
  for (let k = 0; k < 4; k++) board([0, y0 + T / 2, -D / 2 + D * (k + 0.5) / 4], W / 2, D / 8 - 0.003, T / 2, 0, 2);                                    // floor
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) board([0, y0 + h2 * (k + 0.5), s * (D / 2 + T / 2)], W / 2 + T, h2 / 2 - 0.002, T / 2, 0, 1);    // long sides, two boards high
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) board([s * (W / 2 + T / 2), y0 + h2 * (k + 0.5), 0], D / 2, h2 / 2 - 0.002, T / 2, 2, 1);        // ends
  for (const s of [-1, 1]) for (const k of [-1, 1]) board([s * (W / 2 - 0.17), y0 + h2, k * (D / 2 + T * 1.45)], h2 + 0.006, 0.036, T * 0.45, 1, 0);     // battens
  for (const s of [-1, 1]) board([s * (W / 2 + T * 1.45), y0 + h2 * 1.45, 0], D / 2 - 0.05, 0.034, T * 0.45, 2, 1);                                     // and one across each end, that the rope goes through
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const tint = new THREE.Color(o.color || 0x9a7a52), add = (ge, m) => { const q = new THREE.Mesh(ge, m); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  add(geo, std(wood ? { map: wood.map, normalMap: wood.nmap, color: tint.clone().lerp(new THREE.Color(1, 1, 1), 0.25).multiplyScalar(2.1), roughness: 0.86 } : { color: tint, roughness: 0.86 }));
  // iron over the corners, and its nails
  const iron = std({ color: 0x23211f, roughness: 0.55, metalness: 0.75 }), parts = [], box = (w, h, d, x, y, z) => parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [y0 + 0.05, H - 0.05]) { box(0.10, 0.03, 0.004, sx * (W / 2 + T - 0.05), y, sz * (D / 2 + T + 0.002)); box(0.004, 0.03, 0.10, sx * (W / 2 + T + 0.002), y, sz * (D / 2 + T - 0.05)); for (const q of [0.02, 0.08]) { box(0.009, 0.009, 0.008, sx * (W / 2 + T - q), y, sz * (D / 2 + T + 0.004)); box(0.008, 0.009, 0.009, sx * (W / 2 + T + 0.004), y, sz * (D / 2 + T - q)); } }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [y0 + 0.05, y0 + h2 - 0.04, y0 + h2 + 0.05, H - 0.05]) box(0.008, 0.008, 0.006, sx * (W / 2 - 0.17), y, sz * (D / 2 + T * 1.95));
  { const P = [], N = [], I = []; let b = 0; for (const q of parts) { P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (const i of q.index.array) I.push(i + b); b += q.attributes.position.count; } const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); m.setIndex(I); add(m, iron); }
  const rope = std({ color: 0xa88f62, roughness: 0.95 });
  for (const s of [-1, 1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.13, 0], [0.035, -0.125, -0.02], [0.055, -0.07, -0.085], [0.058, 0, -0.10], [0.055, 0.07, -0.085], [0.035, 0.125, -0.02], [0, 0.13, 0]].map(([a, z, y]) => new THREE.Vector3(s * (W / 2 + T * 1.9 + a), y0 + h2 * 1.45 + y, z))), 20, 0.0105, 7), rope);
  // stencilled on both long sides
  { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 62px "IBM Plex Mono", ui-monospace, monospace'; x.fillText((o.name || 'arms').toUpperCase(), 256, 46, 490); x.font = '500 28px "IBM Plex Mono", ui-monospace, monospace'; x.fillText('GARDEN OF DELIGHT · SHIP’S STORES', 256, 98, 490);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = 0.25 + 0.5 * ((i * 0.618) % 1); x.fillRect((i * 97.3) % 512, (i * 53.9) % 128, 1 + (i % 5), 1 + (i % 2)); }   // worn
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const m = std({ map: t, color: 0x15130f, transparent: true, opacity: 0.82, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.18), m); q.position.set(0, y0 + h2 * 1.02, s * (D / 2 + T + 0.0015)); if (s < 0) q.rotation.y = Math.PI; q.receiveShadow = true; g.add(q); } }
  return g;
}
