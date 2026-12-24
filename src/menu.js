// menu.js: the garden's menu. One card with everything that isn't in your hands: the tools, the views, company, settings, and the time of
// day and the season on two dials. By touch it opens from the button at the top left (touchui.js), on a keyboard from Tab (or Esc, as the
// mouse is given back), on a controller from Options. A finger or the mouse presses its tiles; so do the arrows and Enter, the d-pad and
// ✕ (or A), and, on a keyboard, the key written in a tile's corner.
import { icon } from './icons.js';

const CSS = `
body:not(.tui) { --el:24px; --er:24px; --et:20px; --eb:20px; --sb:0px; }
@keyframes menuIn { from { opacity:0; transform:translateY(7px); } }
/* the menu */
#tmenu { position:fixed; inset:0; z-index:24; display:none; font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace; color:#f1ece2; -webkit-user-select:none; user-select:none; touch-action:manipulation; } #tmenu.in { display:block; }
#tmenu .shade { position:absolute; inset:0; background:rgba(4,6,9,.34); }
#tmenu .mcard { position:absolute; left:var(--el); top:var(--et); width:min(700px, calc(100% - var(--el) - var(--er))); max-height:calc(100% - var(--et) - max(10px, var(--sb))); overflow-y:auto; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; box-sizing:border-box; display:grid; grid-template-columns:minmax(0, 1.1fr) minmax(0, 1fr); gap:14px 20px; padding:14px 16px 16px; background:rgba(9,12,16,.82); border:1px solid rgba(233,228,218,.2); border-radius:22px; -webkit-backdrop-filter:blur(14px) saturate(1.2); backdrop-filter:blur(14px) saturate(1.2); animation:menuIn .18s ease-out; }
#tmenu .tiles { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:8px; align-content:start; } #tmenu button { -webkit-tap-highlight-color:transparent; font:inherit; color:inherit; cursor:pointer; touch-action:manipulation; }
#tmenu .tile { height:66px; border-radius:15px; background:rgba(233,228,218,.055); border:1px solid rgba(233,228,218,.13); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:0 2px; font-size:10.5px; } #tmenu .tile:active { background:rgba(233,228,218,.24); } #tmenu .tile.on { background:rgba(70,170,195,.3); border-color:rgba(160,240,255,.5); } #tmenu .tile.off { opacity:.35; }
#tmenu .dials { display:flex; flex-direction:column; gap:10px; min-width:0; } #tmenu .dial { border-radius:15px; background:rgba(233,228,218,.055); border:1px solid rgba(233,228,218,.13); padding:9px 13px 5px; }
#tmenu .dh { display:flex; align-items:center; gap:8px; font-size:12px; min-height:38px; } #tmenu .dh svg { flex:none; opacity:.8; } #tmenu .dh .g { flex:1; min-width:0; } #tmenu .dh button { height:36px; border-radius:18px; padding:0 13px; background:rgba(233,228,218,.08); border:1px solid rgba(233,228,218,.2); font-size:11px; white-space:nowrap; min-width:0; } #tmenu .dh button:active { background:rgba(233,228,218,.26); }
#tmenu #dLabel { font:inherit; color:inherit; letter-spacing:0; text-transform:none; min-width:58px; text-align:left; text-wrap:balance; line-height:1.3; }
#tmenu input[type=range] { -webkit-appearance:none; appearance:none; display:block; width:100%; height:40px; margin:0; background:linear-gradient(rgba(233,228,218,.3), rgba(233,228,218,.3)) center / 100% 3px no-repeat; outline:none; touch-action:pan-y; } #tmenu input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:28px; height:28px; border-radius:50%; background:#f1ece2; border:0; box-shadow:0 1px 6px rgba(0,0,0,.5); }
/* while a dial is being turned the rest of the menu clears out of the way of the sky */
#tmenu.sliding .shade { opacity:0; } #tmenu .shade, #tmenu .mcard, #tmenu .tiles, #tmenu .dial { transition:opacity .2s, background .2s, border-color .2s; } #tmenu.sliding .mcard { background:transparent; border-color:transparent; -webkit-backdrop-filter:none; backdrop-filter:none; } #tmenu.sliding .tiles, #tmenu.sliding .dial:not(.now) { opacity:0; } #tmenu.sliding .dial.now { background:rgba(9,12,16,.62); }
@media (max-width:640px) { #tmenu .dh button { padding:0 10px; } #tmenu .dh svg { display:none; } } @media (max-width:560px) { #tmenu .mcard { grid-template-columns:minmax(0, 1fr); } }
@media (max-height:335px) { #tmenu .tile { height:58px; } #tmenu .mcard { padding:10px 12px; gap:10px 14px; } #tmenu .dial { padding:5px 12px 2px; } }

/* with keys, a mouse or a controller: in the middle of the screen, with the key for a thing in its corner */
#tmenu .tile { position:relative; } #tmenu .tile kbd { display:none; }
body:not(.tui) #tmenu { touch-action:auto; } body:not(.tui) #tmenu .mcard { left:50%; top:50%; transform:translate(-50%, -50%); animation:menuFade .16s ease-out; width:min(820px, calc(100% - 40px)); padding:20px 22px 18px; gap:16px 24px; } @keyframes menuFade { from { opacity:0; } }
body:not(.tui) #tmenu .tile { height:78px; font-size:11.5px; } body:not(.tui) #tmenu .tile:hover, body:not(.tui) #tmenu .dh button:hover { background:rgba(233,228,218,.15); }
#tmenu.bykeys .tile kbd { display:block; position:absolute; right:6px; top:5px; font:inherit; font-size:9.5px; line-height:1.4; color:rgba(241,236,226,.62); padding:0 4px; border:1px solid rgba(233,228,218,.22); border-radius:4px; }
#tmenu .foot { display:none; } body:not(.tui) #tmenu .foot { display:block; grid-column:1 / -1; font-size:10.5px; color:rgba(241,236,226,.55); text-align:center; } #tmenu.sliding .foot { opacity:0; }
#tmenu .at { outline:2px solid #bff6ff; outline-offset:2px; } #tmenu input.at { outline-offset:-8px; border-radius:20px; }
`;

/**
 * o: { tiles: [{ id, icon, label, key (what is written in its corner), code (the key itself), go(), show(), on(), off(), stay }], dials: { time: { slider, buttons }, season: { label, slider, buttons } },
 *      closePanels(), device(): 'keys' | 'pad' | 'touch', foot(): the line along its foot, closed(acted): it has been shut (acted: by something chosen from it) }
 */
export function createMenu(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'tmenu'; el.innerHTML = '<div class="shade"></div><div class="mcard" role="dialog" aria-label="menu"><div class="tiles"></div><div class="dials"></div><div class="foot"></div></div>'; document.body.appendChild(el);
  const card = el.querySelector('.mcard'), shade = el.querySelector('.shade'), foot = el.querySelector('.foot'), told = []; let isOpen = false, at = null;
  const press = q => { if (q.off && q.off()) return; if (!q.stay) shut(true); q.go(); if (q.stay) draw(); else if (o.closed) o.closed(true); };
  const tiles = o.tiles.map(q => { const b = document.createElement('button'); b.className = 'tile'; b.type = 'button'; el.querySelector('.tiles').appendChild(b); b.addEventListener('click', e => { e.stopPropagation(); press(q); }); return [q, b]; });
  { const D = el.querySelector('.dials'); let timer = 0;
    const mk = (ic, name, head, slider) => { const d = document.createElement('div'); d.className = 'dial'; d.innerHTML = `<div class="dh">${icon(ic, 20)}<span class="g"></span></div>`; D.appendChild(d); const h = d.firstChild, g = h.querySelector('.g');
      if (typeof name === 'string') g.textContent = name; else { g.replaceWith(name); name.classList.add('g'); } for (const b of head) h.appendChild(b); d.appendChild(slider);
      slider.addEventListener('input', () => { clearTimeout(timer); for (const x of D.children) x.classList.toggle('now', x === d); el.classList.add('sliding'); timer = setTimeout(() => { el.classList.remove('sliding'); d.classList.remove('now'); }, 700); }); };
    mk('sun', 'time of day', o.dials.time.buttons, o.dials.time.slider); mk('leaf', o.dials.season.label, o.dials.season.buttons, o.dials.season.slider); }
  shade.addEventListener('click', () => close()); for (const ev of ['touchstart', 'pointerdown', 'mousedown', 'click', 'wheel']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  function draw() {
    const d = o.device();
    for (const [q, b] of tiles) { b.style.display = !q.show || q.show() ? '' : 'none'; const l = typeof q.label === 'function' ? q.label() : q.label, h = icon(typeof q.icon === 'function' ? q.icon() : q.icon, 25) + `<span>${l}</span>` + (q.key && d === 'keys' ? `<kbd>${q.key}</kbd>` : ''); if (b._h !== h) b.innerHTML = b._h = h; b.classList.toggle('on', !!(q.on && q.on())); b.classList.toggle('off', !!(q.off && q.off())); }
    el.classList.toggle('bykeys', d === 'keys'); foot.textContent = o.foot ? o.foot(d) : '';
  }
  const mark = b => { if (at) at.classList.remove('at'); at = b; if (at) { at.classList.add('at'); if (at.scrollIntoView) at.scrollIntoView({ block: 'nearest' }); } };
  function open() { if (isOpen) return; if (o.closePanels) o.closePanels(); isOpen = true; draw(); card.scrollTop = 0; el.classList.add('in'); el.classList.remove('sliding'); mark(o.device() === 'pad' ? stops()[0] : null); for (const f of told) f(true); }
  function shut() { if (!isOpen) return false; isOpen = false; el.classList.remove('in', 'sliding'); mark(null); if (el.contains(document.activeElement)) document.activeElement.blur(); for (const f of told) f(false); return true; }
  function close() { if (shut() && o.closed) o.closed(false); }
  const stops = () => [...el.querySelectorAll('.tile, .dial button, .dial input')].filter(b => b.getBoundingClientRect().width > 1);
  /** To the nearest thing that way; on a dial, left and right turn it. */
  function move(dx, dy) {
    if (!isOpen) return; if (!at || !at.isConnected || at.getBoundingClientRect().width < 1) { mark(stops()[0]); return; }
    if (dx && at.tagName === 'INPUT') { const lo = +at.min, hi = +at.max, n = Math.min(hi, Math.max(lo, +at.value + dx * (hi - lo) / 48)); at.value = n; at.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const c = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; }, [x, y, R] = c(at); let best = null, bd = 1e9;
    for (const b of stops()) { if (b === at) continue; const [bx, by, r] = c(b), fwd = dx ? (bx - x) * dx : (by - y) * dy; if (fwd < 8) continue;
      const side = dx ? Math.max(0, r.top - R.bottom, R.top - r.bottom) + Math.abs(by - y) * 0.6 : Math.max(0, r.left - R.right, R.left - r.right) * 2 + Math.abs(bx - x) * 0.3, d = fwd + side * 2.2; if (d < bd) { bd = d; best = b; } }
    if (best) mark(best);
  }
  const go = () => { if (isOpen && at && at.tagName !== 'INPUT') { at.click(); if (isOpen) draw(); } };
  /** A key, with the menu up. */
  function key(code) {
    const M = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code]; if (M) { move(...M); return; }
    if (code === 'Enter' || code === 'Space') { go(); return; } if (code === 'Escape' || code === 'Tab' || code === 'KeyQ') { close(); return; }
    const t = tiles.find(([q]) => q.code === code && (!q.show || q.show())); if (t) press(t[0]);
  }
  return { open, close, toggle() { isOpen ? close() : open(); }, get isOpen() { return isOpen; }, move, go, key, draw, el, onToggle(f) { told.push(f); }, get at() { return at; } };
}
