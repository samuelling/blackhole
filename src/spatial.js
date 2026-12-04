// spatial.js: where the garden's sounds come from.
//
// The listener is your head (the camera), set every frame. A "spot" is a place in the world that sound plays from: connect a source
// to it and it is heard from there, by the shape of a head and ears (HRTF panning: best on headphones, and still right-to-left on
// speakers). A spot with rolloff 0 gives direction only, for sounds whose loudness the game already works out from how near you are
// (the brook, a void's rumble); with a rolloff it fades with distance itself (a void going pop across the garden).
//
// Turned off (Settings → Sound → Spatial sound), every spot sits at your ear: no direction, no fading, as it was before there were any.
export function createSpatial(ctx, camera) {
  const L = ctx.listener, spots = new Set(), ear = [0, 1.6, 0];
  let on = true, fx = 0, fy = 0, fz = -1;
  const e = camera.matrixWorld.elements;
  const aim = (p, v) => { if (Math.abs(p._v - v) < 1e-4) return; p._v = v; p.setTargetAtTime(v, ctx.currentTime, 0.03); };
  function place(n, x, y, z, now) {
    if (n.positionX) { if (now) { n.positionX.value = n.positionX._v = x; n.positionY.value = n.positionY._v = y; n.positionZ.value = n.positionZ._v = z; } else { aim(n.positionX, x); aim(n.positionY, y); aim(n.positionZ, z); } }
    else n.setPosition(x, y, z);
  }
  /** Every frame: your head is where the camera is, looking where it looks; and every spot is put where it belongs. */
  function listen() {
    camera.updateMatrixWorld();
    ear[0] = e[12]; ear[1] = e[13]; ear[2] = e[14]; fx = -e[8]; fy = -e[9]; fz = -e[10];
    const fl = Math.hypot(fx, fy, fz) || 1, ul = Math.hypot(e[4], e[5], e[6]) || 1;
    if (L.positionX) { aim(L.positionX, ear[0]); aim(L.positionY, ear[1]); aim(L.positionZ, ear[2]); aim(L.forwardX, fx / fl); aim(L.forwardY, fy / fl); aim(L.forwardZ, fz / fl); aim(L.upX, e[4] / ul); aim(L.upY, e[5] / ul); aim(L.upZ, e[6] / ul); }
    else { L.setPosition(ear[0], ear[1], ear[2]); L.setOrientation(fx / fl, fy / fl, fz / fl, e[4] / ul, e[5] / ul, e[6] / ul); }
    for (const s of spots) if (on) place(s, s.at[0], s.at[1], s.at[2]); else place(s, ear[0], ear[1], ear[2]);
  }
  /** A place for sound, playing into dest from (x, y, z). ref: the distance at which it is at full strength; rolloff: how fast it fades
   *  beyond that (0: not at all); life: seconds after which it is taken away (a one-off), 0 to keep it. Returns the node to connect to. */
  function spot(dest, x, y, z, { ref = 4, rolloff = 1, life = 0 } = {}) {
    const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = rolloff; p.maxDistance = 10000;
    p.at = [x, y, z]; p.move = (x, y, z) => { p.at[0] = x; p.at[1] = y; p.at[2] = z; };
    if (on) place(p, x, y, z, true); else place(p, ear[0], ear[1], ear[2], true);
    p.connect(dest); spots.add(p);
    if (life) setTimeout(() => { spots.delete(p); try { p.disconnect(); } catch (err) {} }, life * 1000 + 400);
    return p;
  }
  return { listen, spot, ear, get on() { return on; }, set on(v) { on = !!v; }, get count() { return spots.size; } };
}
