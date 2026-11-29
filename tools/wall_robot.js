// wall_robot.js: a waller for the bake (tools/bake_wall_start.py loads this into the running garden).
//
// It builds a stint with the game's own stones and physics: it opens the stint (so the suit brings the pile), then takes stones from
// the pile one at a time and sets each where a waller would. Footings first; then the two faces a course at a time, each course brought
// up to a line, every stone length into the wall where it fits and its end kept off the joint beneath it; hearting packed into the
// middle behind each course; throughs across at half height; the faces again to full height; copes on edge along the top.
//
// Each stone is set by a shape-cast straight down onto what is there, left to the physics until it has found its seat, and then made
// fast (a fixed body), so the wall below never creeps while the wall above goes on. That is the one liberty taken: a wall that stood
// through every later stone without moving. In the stints the garden leaves "put away" those stones stay fast when a player takes the
// stint up (their entries carry { f: 1 }): what was there before you is bedded in, and you build on it.
//
// `lim(x)` is how high the wall may stand at x (the stepped end is that function sloping down to nothing).
window.__wallRobot = async function (U, id, opt = {}) {
  const W = U.walling, R = (await import('/vendor/rapier/rapier.es.js')).default;
  if (!(await W.start(W.stints[id], opt.type))) return { error: 'could not start' };
  W._t.deliver();
  const A = W._a, world = A.physics.world, spec = A.spec, L = spec.L, H = spec.H, half = L / 2;
  const step = n => { for (let i = 0; i < n; i++) world.step(A.physics.events); };
  const lim = opt.lim || (() => H), foot = opt.foot || (() => true), cope = opt.cope || (() => true);
  let rs = ((opt.seed || 1) * 7919 + id * 104729) >>> 0; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
  // what stands at each end while it is built: the stint beside it (or the gate's pier), as a block
  for (const sg of opt.ends || []) A.physics.addBox(0.2, 1.2, 0.62, sg * (half + 0.2), 1.2, 0, 0.8);
  step(240);                                             // the pile comes to rest

  // ---- quaternions, and a stone's box when turned
  const qY = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }), qZ = a => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
  const qMul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
  function ext(st, q) {
    const hp = st.hullPoints, e = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 };
    for (let i = 0; i < hp.length; i += 3) {
      const x = hp[i], y = hp[i + 1], z = hp[i + 2];
      const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
      const X = x + q.w * tx + (q.y * tz - q.z * ty), Y = y + q.w * ty + (q.z * tx - q.x * tz), Z = z + q.w * tz + (q.x * ty - q.y * tx);
      if (X < e.x0) e.x0 = X; if (X > e.x1) e.x1 = X; if (Y < e.y0) e.y0 = Y; if (Y > e.y1) e.y1 = Y; if (Z < e.z0) e.z0 = Z; if (Z > e.z1) e.z1 = Z;
    }
    e.w = e.x1 - e.x0; e.h = e.y1 - e.y0; e.d = e.z1 - e.z0; return e;
  }
  const pose = st => { const t = st.body.translation(), r = st.body.rotation(); return { t: { x: t.x, y: t.y, z: t.z }, r: { x: r.x, y: r.y, z: r.z, w: r.w } }; };
  const put = (st, t, r) => { st.body.setTranslation(t, true); st.body.setRotation(r, true); st.body.setLinvel({ x: 0, y: 0, z: 0 }, true); st.body.setAngvel({ x: 0, y: 0, z: 0 }, true); };
  const fast = st => { st.body.setLinvel({ x: 0, y: 0, z: 0 }, false); st.body.setAngvel({ x: 0, y: 0, z: 0 }, false); st.body.setBodyType(R.RigidBodyType.Fixed, false); st.set = true; };
  const upY = st => { const r = st.body.rotation(); return 1 - 2 * (r.x * r.x + r.z * r.z); };   // how upright its own up still is
  const DOWN = { x: 0, y: -1, z: 0 };
  const top = (x, z) => { const h = world.castRay(new R.Ray({ x, y: 2.6, z }, DOWN), 4, true); return h ? 2.6 - h.timeOfImpact : 0; };
  /** Set st at (x, z) turned q: straight down onto whatever is there. */
  function setDown(st, x, z, q, from) {
    put(st, { x, y: from, z }, q); step(1);
    const sc = world.castShape({ x, y: from, z }, q, DOWN, st.collider.shape, 0, 4, true, undefined, undefined, st.collider, st.body);
    const y = sc ? from - sc.time_of_impact + 0.003 : from; put(st, { x, y, z }, q); return y;
  }
  const supply = cls => A.stones.filter(s => s.cls === cls && !s.used);
  const home = new Map(A.stones.map(s => [s, pose(s)]));
  const back = st => { const p = home.get(st); put(st, { x: p.t.x, y: p.t.y + 0.04, z: p.t.z }, p.r); st.used = 'back'; };
  const slots = { builder: [], cope: [] };               // where stones of each kind lay in the pile, now gone into the wall
  let more = 0;
  function stock(cls, want = 14) {   // the pile is running short: the suit brings more, to where the others lay
    if (!slots[cls] || supply(cls).length >= want || more >= (opt.more ?? 60)) return;
    const n0 = A.stones.length;
    for (let i = 0; i < 14; i++) { const sl = slots[cls].shift() || { x: -half + rnd() * L, z: 9.2 + rnd() * 1.2 }; A.queue.push([cls, A.seedNext++, sl.x, sl.z, cls === 'cope' ? Math.PI / 2 : rnd() * 6.28, {}]); }
    W._t.deliver(); more++; step(12); for (const st of A.stones.slice(n0)) home.set(st, pose(st));
  }
  const took = st => { const h = home.get(st); if (h && slots[st.cls]) slots[st.cls].push({ x: h.t.x, z: h.t.z }); };

  // ---- the faces: a course at a time, to a line
  const DX = 0.03, NX = Math.floor(L / DX), xi = i => -half + (i + 0.5) * DX;
  const prof = { 1: new Float32Array(NX), [-1]: new Float32Array(NX) }, blocked = { 1: new Uint8Array(NX), [-1]: new Uint8Array(NX) }, laid = { 1: [], [-1]: [] };
  function measure(F) { const p = prof[F]; for (let i = 0; i < NX; i++) { const hw = spec.halfWidth(p[i]); p[i] = Math.max(0, top(xi(i), F * (hw - 0.09)), top(xi(i), F * (hw - 0.17))); } }
  let placed = 0, failed = 0, held = 0, MINH = 0.05; const fails = { 1: {}, [-1]: {} };
  /** One stone into face F: at the leftmost place still short of the line. cap(x): how high its top may come there (0: nothing).
   *  Returns false when the course is as full as it will get. */
  function faceStone(F, classes, cap, o = {}) {
    measure(F); const p = prof[F], bl = blocked[F];
    let a = -1; for (let i = 0; i < NX; i++) { if (bl[i]) continue; if (o.ground && p[i] > 0.05) continue; if (cap(xi(i)) - p[i] < MINH) continue; a = i; break; }
    if (a < 0) return false;
    let b = a; while (b + 1 < NX && !bl[b + 1] && Math.abs(p[b + 1] - p[a]) <= 0.03 && cap(xi(b + 1)) - p[b + 1] >= MINH) b++;
    const xa = xi(a) - DX / 2, xb = xi(b) + DX / 2, gw = xb - xa;
    for (const c of classes) stock(c, 30);
    let pick = null;
    for (const st of classes.flatMap(c => supply(c))) for (const mode of ['in', 'along']) {
      if (st.notAt === a) continue;
      const yaw = (mode === 'in' ? Math.PI / 2 : 0) + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.07, q = qY(yaw), e = ext(st, q);
      if (e.w > L - 0.02) continue;
      // against the stone to its left; if the low place is narrower than it is, over the middle of that
      let xl = e.w <= gw + 0.03 || gw > 0.2 ? xa + 0.004 : (xa + xb) / 2 - e.w / 2; xl = Math.max(-half + 0.003, Math.min(half - 0.003 - e.w, xl));
      let y0 = 0, yLo = 9; for (let i = Math.max(0, Math.floor((xl + half) / DX + 0.3)); i < NX && xi(i) < xl + e.w - 0.01; i++) { y0 = Math.max(y0, p[i]); yLo = Math.min(yLo, p[i]); }
      if (o.ground && y0 > 0.05) continue;
      const head = Math.min(cap(xl + 0.02), cap(xl + e.w - 0.02)) - y0, hw = spec.halfWidth(y0 + e.h / 2);
      if (e.h > head + 0.022) continue;
      if (e.d > hw + (o.ground ? 0.06 : 0.03)) continue;                         // keep to its own half of the wall
      let sc = (mode === 'in' ? -0.1 : 0) + rnd() * 0.03;
      sc += o.ground ? Math.abs(e.h - 0.21) * 2 : Math.abs(head - e.h) * 3;      // up to the line (footings: of a height)
      sc += Math.max(0, y0 - yLo - 0.03) * 4;                                    // a level bed
      const rest = xb - (xl + e.w); if (rest > 0.03 && rest < 0.13) sc += 0.2;    // not leaving a slot nothing will go in
      const xr = xl + e.w;
      for (const s of laid[F]) { if (Math.abs(s.y1 - y0) > 0.07 || s.x1 < xl - 0.05 || s.x0 > xr + 0.05) continue;   // one over two: its end not over a joint beneath
        if (Math.abs(s.x1 - xr) < 0.05 && xr < half - 0.06) sc += 0.8; if (Math.abs(s.x0 - xr) < 0.05) sc += 0.8; }
      sc -= (e.w * e.h * e.d) * (1.2 - y0 / H) * 4;                            // the big ones low down
      sc += Math.max(0, hw - e.d - 0.14) * 0.8;                                // not a thin skin on a wide wall
      if (!pick || sc < pick.sc) pick = { st, q, e, hw, sc, xl, y0 };
    }
    if (!pick) { for (let i = a; i <= Math.min(NX - 1, a + 1); i++) bl[i] = 1; return true; }
    const { st, q, e, hw, xl } = pick;
    const x = xl - e.x0, z = F > 0 ? hw - 0.012 - e.z1 : -(hw - 0.012) - e.z0;
    const y = setDown(st, x, z, q, pick.y0 + e.h + 0.6); step(opt.rest || 40);
    const t = st.body.translation(), v = st.body.linvel(), e1 = ext(st, st.body.rotation()), hwNow = spec.halfWidth(t.y), outer = F > 0 ? t.z + e1.z1 : -(t.z + e1.z0);
    // it has to come to rest in the face: not out past the line, not fallen in or over or away along the wall
    if (outer > hwNow + 0.035 || outer < hwNow - 0.15 || upY(st) < 0.8 || t.y < y - 0.2 || Math.abs(t.x - x) > 0.18 || Math.hypot(v.x, v.y, v.z) > 0.2) {
      failed++; fails[F][a] = (fails[F][a] || 0) + 1;
      if (fails[F][a] < 3) { const p0 = home.get(st); put(st, { x: p0.t.x, y: p0.t.y + 0.04, z: p0.t.z }, p0.r); st.notAt = a; step(4); return true; }
      // nothing will sit there of itself: this one is held where it was set, and pinned (a waller's wedge under it)
      setDown(st, x, z, q, pick.y0 + e.h + 0.6); held++;
      const t2 = st.body.translation(); st.used = 'wall'; fast(st); laid[F].push({ x0: t2.x + e.x0, x1: t2.x + e.x1, y0: t2.y + e.y0, y1: t2.y + e.y1 }); placed++; took(st); return true;
    }
    st.used = 'wall';
    fast(st); laid[F].push({ x0: t.x + e1.x0, x1: t.x + e1.x1, y0: t.y + e1.y0, y1: t.y + e1.y1 });
    placed++; took(st); return true;
  }
  /** Small stone into the middle, where there is a hole for it, up to just under the lower face (or yMax). */
  function heart(yMax, passes = 2) {
    let n = 0; const pile = supply('hearting');
    for (let pass = 0; pass < passes; pass++) {
      measure(1); measure(-1); let k = 0;
      for (let i = 2; i < NX - 2 && pile.length; i += 2) {
        const x = xi(i), f = Math.min(prof[1][i], prof[-1][i], yMax); if (f < 0.1) continue;
        const hw = spec.halfWidth(f) - 0.16; if (hw < 0.015) continue;
        for (const kz of [-0.6, 0, 0.6]) {
          const z = kz * hw + (rnd() - 0.5) * 0.03, t = top(x, z); if (t > f - 0.08 || !pile.length) continue;
          const st = pile.pop();
          put(st, { x: x + (rnd() - 0.5) * 0.03, y: t + 0.05, z }, qMul(qY(rnd() * 6.28), qZ((rnd() - 0.5) * 0.5))); step(14);
          const p = st.body.translation();
          if (Math.abs(p.z) > spec.halfWidth(p.y) - 0.06 || Math.abs(p.x) > half || p.y > f + 0.02) { back(st); continue; }
          st.used = 'heart'; fast(st); n++; k++;
        }
      }
      if (!k) break;
    }
    if (supply('hearting').length < 30 && more < (opt.more ?? 60)) { const n0 = A.stones.length; for (let i = 0; i < 40; i++) A.queue.push(['hearting', A.seedNext++, A.heaps[i % A.heaps.length][0] + (rnd() - 0.5) * 0.7, A.heaps[i % A.heaps.length][1] + (rnd() - 0.5) * 0.7, rnd() * 6.28, { lift: 0.2 + rnd() * 0.3 }]); W._t.deliver(); step(60); for (const st of A.stones.slice(n0)) home.set(st, pose(st)); }
    return n;
  }
  /** A course on both faces, up to cap, then the hearting behind it. */
  function course(classes, cap, o = {}) {
    for (const F of [1, -1]) { blocked[F].fill(0); fails[F] = {}; let n = 0; while (faceStone(F, classes, cap, o) && n++ < 400); }
    return heart(o.heartTo ?? 9, 2);
  }
  const hts = () => supply('builder').map(st => ext(st, qY(0)).h).sort((a, b) => b - a);
  const lines = [], atLine = T => x => (lim(x) >= T - 0.004 ? T : 0);
  /** Courses from the line T up to the line top: each as thick as the bigger stones left. */
  function lift(T, topLine) {
    let guard = 0;
    while (T < topLine - 0.02 && guard++ < 30) {
      stock('builder', 30); const h = hts(), hk = h.length ? h[Math.min(h.length - 1, 8)] : 0.12, left = topLine - T; MINH = Math.max(0.03, h[h.length - 1] - 0.008);
      T = left <= hk * 1.5 ? topLine : left < 2 * hk ? T + left / 2 : T + hk;
      course(['builder'], atLine(T), { heartTo: T }); lines.push(+T.toFixed(3));
      console.log('R: stint', id, 'line', T.toFixed(2), 'placed', placed, 'failed', failed);
    }
    return T;
  }

  // 1. footings: the big stones, on the ground, under each face
  course(['foundation'], x => (foot(x) ? 0.4 : 0), { ground: true });
  const nFoot = placed; measure(1); measure(-1);
  const tops = [...prof[1], ...prof[-1]].filter(v => v > 0.08).sort((a, b) => a - b), footTop = tops.length ? tops[Math.floor(tops.length * 0.75)] : 0.25;
  // 2. the first lift, to half height
  const MID = Math.max(0.5, footTop + 0.2);
  lift(footTop - 0.02, MID);
  // 3. throughs: right across, about a pace apart
  let nThrough = 0;
  { measure(1); measure(-1); const ts = supply('through'); let x = -half + 0.42 + rnd() * 0.12;
    for (; x < half - 0.3 && ts.length; x += 0.86 + rnd() * 0.12) {
      const st = ts[0], q = qY(Math.PI / 2 + (rnd() - 0.5) * 0.06), e = ext(st, q);
      let yb = 0; for (const F of [1, -1]) for (let i = Math.max(0, Math.floor((x - e.w / 2 + half) / DX)); i < NX && xi(i) < x + e.w / 2; i++) yb = Math.max(yb, prof[F][i]);
      if (yb < MID - 0.2 || yb > MID + 0.08 || lim(x + e.w / 2) < yb + e.h - 0.02) continue;
      ts.shift(); const X = x - (e.x0 + e.x1) / 2, Z = -(e.z0 + e.z1) / 2; setDown(st, X, Z, q, yb + e.h + 0.6); st.used = 'wall'; step(36);
      const t = st.body.translation(); if (upY(st) < 0.92 || Math.abs(t.z - Z) > 0.05 || Math.abs(t.x - X) > 0.08) setDown(st, X, Z, q, yb + e.h + 0.6);   // (it rocked: held level, and pinned)
      fast(st); nThrough++;
    } }
  // 4. the second lift, to the top
  lift(MID, H);
  heart(H - 0.02, 2);
  // 5. copes: on edge, across the wall, one against the next (the suit brings as many as the top takes)
  let nCope = 0;
  { let need = 0; for (let x = -half; x < half; x += 0.05) if (cope(x + 0.02)) need += 0.05;
    const cw = () => supply('cope').reduce((a, st) => a + ext(st, qZ(Math.PI / 2)).w, 0); let g = 0; while (need > 0.2 && cw() < need + 0.3 && g++ < 8) stock('cope', 1e9);
    const cs = supply('cope'), row = []; let x0 = -half; while (x0 < half && !cope(x0 + 0.06)) x0 += 0.05; let x1 = x0; while (x1 < half - 0.001 && cope(x1 + 0.05)) x1 = Math.min(half, x1 + 0.05);
    let sum = 0;
    for (const st of cs) { const q = qMul(qY(rnd() < 0.5 ? 0 : Math.PI), qZ(Math.PI / 2 * (rnd() < 0.5 ? 1 : -1))), e = ext(st, q); if (sum + e.w > x1 - x0 - 0.004) continue; row.push({ st, q, e }); sum += e.w; }
    const gap = row.length ? (x1 - x0 - sum) / row.length : 0; let x = x0 + gap / 2;
    for (const { st, q, e } of row) {
      const xc = x + e.w / 2, t = Math.max(top(xc, 0.1), top(xc, -0.1), top(xc, 0));
      if (t > H - 0.25) { took(st); setDown(st, x - e.x0, -(e.z0 + e.z1) / 2 + (rnd() - 0.5) * 0.02, q, t + e.h + 0.3); st.used = 'wall'; step(2); fast(st); nCope++; }
      x += e.w + gap;
    } }
  step(60);                                              // (the pile, where stones were taken from it)
  const res = W._t.read();
  const out = { id, placed, failed, held, more, lines, nFoot, nThrough, nCope, hearting: A.stones.filter(s => s.used === 'heart').length, stones: A.stones.length,
    read: { footings: [res.footings.covA, res.footings.covB].map(v => +v.toFixed(2)), height: +res.height.toFixed(2), min: +(res.minHeight || 0).toFixed(2), throughs: res.throughs, copes: +res.copeCov.toFixed(2), fill: +res.heartingFill.toFixed(2), running: res.running, traced: res.traced, proud: res.proud, inWall: res.inWall } };
  if (opt.end === 'finish') out.ok = W.finish();
  else { for (const st of A.stones) if (st.set) st.src = { f: 1 }; W.pause(); }   // put away: what was set stays fast
  return out;
};
