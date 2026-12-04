// padcursor.js: a pointer for the controller. Some of what is on screen was made for a mouse: Settings, the room panel, the rail of
// buttons along the bottom, lists. With the pointer out, the left stick moves it, ✕ (or R2) presses what it is on, the right stick
// scrolls what is under it, the d-pad's left and right nudge a slider, and ○ puts it away (closing what was open: main.js).
// It presses things the way a mouse would, as far as a page can: buttons and sliders answer; a text box takes the focus (and wants
// a keyboard after that); the few things a browser only allows from a real click (full screen, pairing a DualSense) may not.
const CSS = `
#padcur { position:fixed; left:0; top:0; z-index:60; width:22px; height:22px; pointer-events:none; display:none; will-change:transform; filter:drop-shadow(0 1px 2px rgba(0,0,0,.7)); }
#padcur.on { display:block; }
.padhover { outline:1px solid #bff6ff !important; outline-offset:2px; }
`;
const PRESSABLE = 'button, a[href], input, select, textarea, label, summary, [role="button"], [data-i], [data-x], [onclick], .row, .tog, .act';

/** o: { game: the game's canvas (never pressed: the pointer is for what is drawn over it), hint(text) } */
export function createPadCursor(o = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'padcur'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<svg viewBox="0 0 22 22" width="22" height="22"><path d="M2 1 L2 17 L6.5 13 L9.5 20 L12.5 18.7 L9.6 12 L15.5 12 Z" fill="#eafcff" stroke="#06181c" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  document.body.append(el);
  let on = false, x = 0, y = 0, hov = null;
  const under = () => { const t = document.elementFromPoint(x, y); return t && t !== o.game && t !== document.body && t !== document.documentElement ? t : null; };
  const place = () => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const t = under(), h = t ? t.closest(PRESSABLE) : null; if (h !== hov) { if (hov) hov.classList.remove('padhover'); hov = h; if (hov) hov.classList.add('padhover'); } };
  function open(at) { if (on) return; on = true; if (at) { x = at[0]; y = at[1]; } else if (!x && !y) { x = innerWidth / 2; y = innerHeight / 2; } x = Math.min(innerWidth - 2, Math.max(0, x)); y = Math.min(innerHeight - 2, Math.max(0, y));
    el.classList.add('on'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* no pointer to give back */ } place(); }
  function close() { if (!on) return; on = false; el.classList.remove('on'); if (hov) hov.classList.remove('padhover'); hov = null; }
  /** Each frame while it is out: (mx, my) the left stick, -1..1, y down; sy the right stick's up and down. */
  function update(dt, mx, my, sy) {
    if (!on) return; const m = Math.hypot(mx, my);
    if (m > 0) { const v = 1300 * Math.pow(Math.min(1, m), 1.7) + 60; x = Math.min(innerWidth - 2, Math.max(0, x + mx / m * v * dt)); y = Math.min(innerHeight - 2, Math.max(0, y + my / m * v * dt)); }
    if (sy) { let t = under(); while (t && t !== document.body) { const cs = getComputedStyle(t); if (t.scrollHeight > t.clientHeight + 1 && /auto|scroll/.test(cs.overflowY)) { t.scrollTop += sy * 900 * dt; break; } t = t.parentElement; } }
    place();
  }
  const fire = (t, type, C = MouseEvent) => t.dispatchEvent(new C(type, { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0, buttons: type.endsWith('down') ? 1 : 0, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
  const slide = (inp, v) => { const lo = +inp.min || 0, hi = inp.max === '' ? 100 : +inp.max, stp = +inp.step || 1; v = Math.min(hi, Math.max(lo, Math.round(v / stp) * stp)); if (String(v) === inp.value) return; inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
  /** Press what the pointer is on. False if it is on nothing (the garden itself). */
  function click() {
    if (!on) return false; const t = under(); if (!t) return false;
    const rng = t.closest('input[type="range"]');
    if (rng) { const r = rng.getBoundingClientRect(), lo = +rng.min || 0, hi = rng.max === '' ? 100 : +rng.max; slide(rng, lo + (hi - lo) * Math.min(1, Math.max(0, (x - r.left - 8) / Math.max(1, r.width - 16)))); return true; }
    const sel = t.closest('select'); if (sel) { sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    const P = window.PointerEvent || MouseEvent; fire(t, 'pointerdown', P); fire(t, 'mousedown'); const txt = t.closest('input, textarea'); if (txt && txt.focus) txt.focus();
    fire(t, 'pointerup', P); fire(t, 'mouseup'); if (t.isConnected) (t.closest('button, a[href], label, summary, input') || t).click();
    requestAnimationFrame(place); return true;
  }
  /** A slider under the pointer, a step down (-1) or up (1). */
  function nudge(d) { if (!on) return; const t = under(), rng = t && t.closest('input[type="range"]'); if (!rng) return; const lo = +rng.min || 0, hi = rng.max === '' ? 100 : +rng.max; slide(rng, +rng.value + d * Math.max(+rng.step || 1, (hi - lo) / 50)); }
  addEventListener('resize', () => { if (on) { x = Math.min(innerWidth - 2, x); y = Math.min(innerHeight - 2, y); place(); } });
  addEventListener('mousemove', e => { if (on && e.isTrusted && (e.movementX || e.movementY)) close(); });   // the real mouse takes it back
  return { open, close, update, click, nudge, toggle() { on ? close() : open(); }, get on() { return on; }, get at() { return [x, y]; }, set at(v) { x = v[0]; y = v[1]; if (on) place(); } };
}
