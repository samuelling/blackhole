// padmap.js: the control map. A drawing of the controller with each button's job written beside it and a line from one to the other,
// for what you are doing right now; L1 and R1 turn to the other things you might be doing, so the whole of it is a few presses away.
// It is in the menu (Options, then △ or “controls”; the keys' ? is the written sheet, help.js, and △ here goes on to that).
// It draws nothing of its own invention: every word comes from gamepad.js's MAP, the table the buttons themselves are read from.

// what you might be doing: [MAP key, what to call it, a line under the title]
const MODES = [
  ['walk', 'walking, hands empty', '{2} does what is in front of you: the screen says what. The d-pad is the tool belt: the one in your hands, pressed again, goes away.'],
  ['L1', 'gestures', 'Hold {4}, on foot, and this is what the buttons do.'],
  ['armed', 'with a gun', 'Shot down, in a room: {0} gets you up where you lie, {1} at the gate.'],
  ['sextant', 'with the sextant', 'A clear night, a named star, three sights far apart round the sky; then work the fix.'],
  ['plant', 'planting', 'With the list open the d-pad goes up and down it and across its kinds, {0} takes the one lit, {1} closes it.'],
  ['build', 'building the wall', 'While you hold a stone the d-pad and bumpers are the stone’s; with nothing in hand the d-pad is the tool belt. (A DualSense connected in Settings also gives the touch pad: a finger up and down for farther and nearer, across to turn.)'],
  ['free', 'a free build', 'As at the wall, with glue.'],
  ['space', 'the space view', ''],
];
const ONFOOT = { walk: 1, armed: 1, sextant: 1, plant: 1 };
const LEFT = [6, 4, 8, 12, 14, 15, 13, 'ls', 10], RIGHT = [7, 5, 9, 3, 2, 1, 0, 'rs', 11], UNDER = [17, 16];

const CSS = `
#padmap { position:fixed; inset:0; z-index:31; display:none; align-items:center; justify-content:center; background:rgba(4,5,8,.5); pointer-events:auto; }
#padmap.on { display:flex; }
#padmap .pmcard { max-width:none; text-shadow:none; position:relative; width:min(1080px, calc(100vw - 24px)); max-height:calc(100vh - 24px); overflow:auto; box-sizing:border-box; font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace; font-size:11px; line-height:1.4;
  letter-spacing:.03em; color:var(--ink,#e9e4da); background:rgba(8,10,14,.92); border:1px solid rgba(233,228,218,.18); border-radius:14px; padding:16px 20px 14px; backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); }
#padmap h2 { font:400 22px 'Cormorant Garamond',Georgia,serif; letter-spacing:.02em; margin:0; }
#padmap .top { display:flex; align-items:baseline; gap:12px; } #padmap .top span { color:var(--dim,#9a958c); font-size:10px; flex:1; }
#padmap .x { background:none; border:1px solid rgba(233,228,218,.2); color:var(--dim,#9a958c); border-radius:999px; font:inherit; padding:4px 10px; cursor:pointer; }
#padmap .tabs { display:flex; flex-wrap:wrap; gap:5px; margin:10px 0 2px; align-items:center; }
#padmap .tabs button { font:inherit; font-size:10px; color:var(--dim,#9a958c); background:none; border:1px solid rgba(233,228,218,.16); border-radius:999px; padding:3px 9px; cursor:pointer; }
#padmap .tabs button.at { color:#06181c; background:#bff6ff; border-color:#bff6ff; } #padmap .tabs button.now::after { content:' · now'; }
#padmap .tabs kbd { opacity:.8; }
#padmap .note { color:var(--dim,#9a958c); font-size:10px; margin:6px 0 0; min-height:1.4em; }
#padmap .map { display:grid; grid-template-columns:minmax(0,1fr) min(380px,36vw) minmax(0,1fr); gap:0 34px; align-items:center; margin-top:8px; }
#padmap .col { display:flex; flex-direction:column; gap:5px; } #padmap .mid { display:flex; flex-direction:column; align-items:center; gap:6px; }
#padmap .pr { display:flex; gap:8px; align-items:flex-start; } #padmap .col.l .pr { flex-direction:row-reverse; text-align:right; }
#padmap .pr span { color:#d6d1c6; padding-top:1px; } #padmap .pr i { display:block; font-style:normal; color:var(--dim,#9a958c); }
#padmap kbd { flex:0 0 auto; font:inherit; font-size:10px; color:var(--ink,#e9e4da); padding:1px 6px; border:1px solid rgba(190,240,255,.45); border-bottom-width:2px; border-radius:5px; background:rgba(120,235,255,.08); white-space:nowrap; }
#padmap .under { display:flex; gap:18px; flex-wrap:wrap; justify-content:center; }
#padmap svg.pad { width:100%; height:auto; display:block; }
#padmap svg.pad .body { fill:rgba(233,228,218,.05); stroke:rgba(233,228,218,.35); stroke-width:1.5; }
#padmap svg.pad .b { fill:rgba(233,228,218,.04); stroke:rgba(233,228,218,.25); stroke-width:1.2; } #padmap svg.pad .b.on { fill:rgba(120,235,255,.22); stroke:#bff6ff; }
#padmap svg.pad text { font:600 10px 'IBM Plex Mono',ui-monospace,Menlo,monospace; fill:rgba(233,228,218,.35); text-anchor:middle; dominant-baseline:central; pointer-events:none; } #padmap svg.pad text.on { fill:#eafcff; }
#padmap svg.lines { position:absolute; left:0; top:0; width:100%; height:100%; pointer-events:none; overflow:visible; } #padmap svg.lines path { fill:none; stroke:rgba(190,240,255,.34); stroke-width:1; }
#padmap svg.lines circle { fill:#bff6ff; }
#padmap .foot { display:flex; flex-wrap:wrap; gap:6px 16px; justify-content:center; color:var(--dim,#9a958c); font-size:10px; margin-top:12px; padding-top:9px; border-top:1px solid rgba(233,228,218,.1); }
@media (max-width:760px) { #padmap .map { grid-template-columns:1fr; gap:10px; } #padmap .mid { order:-1; } #padmap .col.l .pr { flex-direction:row; text-align:left; } #padmap svg.lines { display:none; } #padmap svg.pad { max-width:340px; margin:0 auto; } }
`;
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/** The controller, drawn: a plain two-grip pad. Each part carries data-b (the standard layout's button number, or ls / rs for the sticks). */
function drawing(N, on) {
  const c = k => (on.has(k) ? ' on' : ''), T = (k, x, y, s) => `<text class="${c(k).trim()}" x="${x}" y="${y}">${esc(s)}</text>`;
  const rect = (k, x, y, w, h, r) => `<rect class="b${c(k)}" data-b="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`, circ = (k, x, y, r) => `<circle class="b${c(k)}" data-b="${k}" cx="${x}" cy="${y}" r="${r}"/>`;
  return `<svg class="pad" viewBox="0 0 420 300" aria-hidden="true">
    ${rect(6, 62, 6, 76, 22, 8)}${T(6, 100, 17, N[6])}${rect(7, 282, 6, 76, 22, 8)}${T(7, 320, 17, N[7])}
    ${rect(4, 62, 32, 76, 16, 6)}${T(4, 100, 40, N[4])}${rect(5, 282, 32, 76, 16, 6)}${T(5, 320, 40, N[5])}
    <path class="body" d="M92 56 Q210 40 328 56 Q372 64 388 140 L404 232 Q410 284 374 286 Q350 286 330 248 L310 214 Q302 202 286 202 L134 202 Q118 202 110 214 L90 248 Q70 286 46 286 Q10 284 16 232 L32 140 Q48 64 92 56 Z"/>
    ${rect(17, 158, 66, 104, 58, 9)}${T(17, 210, 95, 'touch pad')}
    ${rect(8, 138, 70, 10, 20, 5)}${rect(9, 272, 70, 10, 20, 5)}
    ${rect(12, 100, 86, 20, 22, 4)}${rect(13, 100, 130, 20, 22, 4)}${rect(14, 76, 109, 23, 20, 4)}${rect(15, 121, 109, 23, 20, 4)}
    ${T(12, 110, 97, '↑')}${T(13, 110, 141, '↓')}${T(14, 87, 119, '←')}${T(15, 133, 119, '→')}
    ${circ(3, 310, 94, 13)}${circ(1, 337, 119, 13)}${circ(0, 310, 144, 13)}${circ(2, 283, 119, 13)}
    ${T(3, 310, 94, N[3])}${T(1, 337, 119, N[1])}${T(0, 310, 144, N[0])}${T(2, 283, 119, N[2])}
    ${circ('ls', 162, 176, 25)}${circ(10, 162, 176, 13)}${T(10, 162, 176, N[10])}${circ('rs', 258, 176, 25)}${circ(11, 258, 176, 13)}${T(11, 258, 176, N[11])}
    ${circ(16, 210, 172, 8)}
  </svg>`;
}

/** o: { pad: the controller (gamepad.js), context(): the MAP key of what you are doing now, sheet(): open the written sheet, pointer(): bring the pointer out, onToggle(open) } */
export function createPadMap(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'padmap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'controller map'); document.body.append(el);
  let isOpen = false, at = 0, nowAt = 0;
  const modeOf = k => { const i = MODES.findIndex(m => m[0] === (k === 'list' ? 'plant' : k === 'down' ? 'armed' : k)); return i < 0 ? 0 : i; };
  /** What each part does in mode k: Map(part -> [the main line, ...lines for it with L2 held]) */
  function jobs(k) {
    const M = o.pad.MAP, N = o.pad.names(), out = new Map(), add = (b, text, sub) => { if (!out.has(b)) out.set(b, [null]); const a = out.get(b); if (sub) a.push(text); else if (a[0] == null) a[0] = text; };
    for (const r of (M[k] || []).concat(k === 'L1' ? [] : M.any)) { const m = typeof r[0] === 'string' ? /^L2\+(\d+)$/.exec(r[0]) : null; if (m) add(+m[1], `with ${N[6]}: ${r[2]}`, true); else if (typeof r[0] === 'number') add(r[0], r[2]); }
    if (k === 'L1') add(4, 'held');
    else if (ONFOOT[k]) add(4, 'hold: gestures, on the d-pad and the four buttons');
    if (k === 'space') { add('rs', 'turn the view round the bubble'); add(6, 'farther'); add(7, 'nearer'); }
    else if (k !== 'L1') { add('ls', 'walk · a lean strolls, half way walks, all the way runs'); add('rs', k === 'build' || k === 'free' ? 'look · the stone hangs where you look' : 'look'); }
    return out;
  }
  function render() {
    const N = o.pad.names(), [k, , note] = MODES[at], J = jobs(k), name = b => b === 'ls' ? 'left stick' : b === 'rs' ? 'right stick' : b === 17 ? (o.pad.kind === 'ps' ? 'touch pad, pressed' : N[17]) : N[b];
    const row = b => { const a = J.get(b); if (!a) return ''; return `<div class="pr" data-b="${b}"><kbd>${esc(name(b))}</kbd><span>${esc(a[0] || '')}${a.slice(1).map(s => `<i>${esc(s)}</i>`).join('')}</span></div>`; };
    el.innerHTML = `<div class="pmcard"><div class="top"><h2>The controller</h2><span>what each part does, for what you are doing</span><button class="x" data-x>close · ${esc(N[1])}</button></div>`
      + `<div class="tabs"><kbd>${esc(N[4])}</kbd>${MODES.map((m, i) => `<button data-i="${i}" class="${i === at ? 'at' : ''}${i === nowAt ? ' now' : ''}">${esc(m[1])}</button>`).join('')}<kbd>${esc(N[5])}</kbd></div>`
      + `<p class="note">${esc(note.replace(/\{(\d+)\}/g, (m, i) => N[+i]))}</p>`
      + `<div class="map"><div class="col l">${LEFT.map(row).join('')}</div><div class="mid">${drawing(N, new Set(J.keys()))}<div class="under">${UNDER.map(row).join('')}</div></div><div class="col r">${RIGHT.map(row).join('')}</div></div>`
      + `<div class="foot"><span><kbd>${esc(N[4])}</kbd> <kbd>${esc(N[5])}</kbd> the other things you might be doing</span><span><kbd>${esc(N[3])}</kbd> every control, written out</span><span><kbd>${esc(N[2])}</kbd> a pointer, for anything made for a mouse</span><span><kbd>${esc(N[1])}</kbd> or <kbd>${esc(N[9])}</kbd> close</span></div>`
      + `<svg class="lines"></svg></div>`;
    requestAnimationFrame(lines);
  }
  /** A line from each written row to its part of the drawing (where the page has laid them out). */
  function lines() {
    const card = el.querySelector('.pmcard'), svg = el.querySelector('svg.lines'); if (!isOpen || !card || !svg) return;
    const C = card.getBoundingClientRect(), sx = card.scrollLeft - C.left, sy = card.scrollTop - C.top; let h = '';
    for (const r of el.querySelectorAll('.pr')) {
      const b = r.dataset.b, part = el.querySelector(`svg.pad [data-b="${b}"]`), kb = r.querySelector('kbd'); if (!part || !kb) continue;
      const K = kb.getBoundingClientRect(), P = part.getBoundingClientRect(), cx = P.left + P.width / 2 + sx, cy = P.top + P.height / 2 + sy, ky = K.top + K.height / 2 + sy;
      // the line stops at the part's edge (its label is in the middle of it)
      const edge = (fx, fy) => { const dx = cx - fx, dy = cy - fy, s = Math.max(Math.abs(dx) / (P.width / 2), Math.abs(dy) / (P.height / 2)); return s > 1 ? [cx - dx / s, cy - dy / s] : [cx, cy]; };
      let px, py;
      if (r.parentElement.classList.contains('under')) { const kx = K.left + K.width / 2 + sx, ty = K.top + sy; [px, py] = edge(kx, ty); h += `<path d="M${kx.toFixed(1)} ${ty.toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)}"/>`; }
      else { const left = r.parentElement.classList.contains('l'), kx = (left ? K.right + 3 : K.left - 3) + sx, mx = kx + (left ? 12 : -12); [px, py] = edge(mx, ky); h += `<path d="M${kx.toFixed(1)} ${ky.toFixed(1)} L${mx.toFixed(1)} ${ky.toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)}"/>`; }
      h += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.8"/>`;
    }
    svg.setAttribute('width', card.scrollWidth); svg.setAttribute('height', card.scrollHeight); svg.style.height = card.scrollHeight + 'px'; svg.innerHTML = h;
  }
  function open() { if (isOpen || !o.pad) return; isOpen = true; at = nowAt = modeOf(o.context()); el.classList.add('on'); render(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* no pointer to give back */ } o.onToggle && o.onToggle(true); }
  function close() { if (!isOpen) return; isOpen = false; el.classList.remove('on'); o.onToggle && o.onToggle(false); }
  function turn(d) { if (!isOpen) return; at = (at + d + MODES.length) % MODES.length; render(); }
  el.addEventListener('mousedown', e => { e.stopPropagation(); const t = e.target.closest('[data-i]'); if (t) { at = +t.dataset.i; render(); } else if (e.target === el || e.target.closest('[data-x]')) close(); });
  el.addEventListener('click', e => e.stopPropagation()); el.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  addEventListener('resize', () => { if (isOpen) requestAnimationFrame(lines); });
  addEventListener('keydown', e => {   // with the map up, real keys do nothing in the garden: the arrows turn its pages, Escape closes it
    if (!isOpen || !e.isTrusted || e.metaKey || e.ctrlKey || e.altKey || /^(Shift|Control|Alt|Meta)/.test(e.code)) return; e.stopImmediatePropagation();
    if (e.code === 'Escape') close(); else if (e.code === 'ArrowLeft') turn(-1); else if (e.code === 'ArrowRight') turn(1);
  }, true);
  return { open, close, turn, toggle() { isOpen ? close() : open(); }, get isOpen() { return isOpen; }, get mode() { return MODES[at][0]; }, modes: MODES.map(m => m[0]),
    /** from the controller: 'prev' / 'next' the other things, 'close', 'sheet' the written one */
    act(a) { if (a === 'prev') turn(-1); else if (a === 'next') turn(1); else if (a === 'close') close(); else if (a === 'sheet') { close(); o.sheet && o.sheet(); } else if (a === 'pointer') { close(); o.pointer && o.pointer(); } } };
}
