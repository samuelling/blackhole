// homescreen.js: the garden full screen on an iPhone. Apple gives a page there no way to fill the screen itself (an iPad, an Android phone
// and a computer all have one: main.js toggleFull), but anything put on the Home Screen opens on its own, with no Safari round it. This is
// the card that shows how.
//
// What is on the Home Screen keeps its things apart from Safari's, so it would open on an empty garden of its own. The icon opens whatever
// address the page has when it is made, though: so while the card is up, the address is your garden's own link (worlds.js), and what opens
// from the icon is the same garden, kept in step with this one. The link lets anyone who has it change your garden, so it is in the
// address only while the card is.

/** Is the garden already on its own, opened from a Home Screen? */
export const onItsOwn = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const CSS = `
#home { position:fixed; inset:0; z-index:70; display:none; align-items:center; justify-content:center; background:rgba(3,4,8,.6); font:13px/1.55 'IBM Plex Mono',ui-monospace,Menlo,monospace; color:#f1ece2; -webkit-user-select:none; user-select:none; } #home.in { display:flex; }
#home .sheet { position:relative; box-sizing:border-box; width:min(560px, calc(100vw - 28px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))); max-height:calc(100% - 20px); overflow:auto; background:rgba(9,12,16,.95); border:1px solid rgba(233,228,218,.2); border-radius:22px; padding:16px 20px 18px; }
#home h2 { font:400 26px/1.15 'Cormorant Garamond',Georgia,serif; margin:0 44px 10px 0; } #home ol { list-style:none; margin:0; padding:0; } #home li { display:flex; align-items:center; gap:13px; padding:7px 0; } #home li b { font-weight:400; color:#fff; } #home li > span:first-child { flex:none; width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; background:rgba(233,228,218,.09); overflow:hidden; } #home li img { width:40px; height:40px; display:block; }
#home p { margin:9px 0 0; font-size:11.5px; color:rgba(241,236,226,.66); } #home .x { position:absolute; right:8px; top:8px; width:46px; height:46px; background:none; border:0; color:inherit; font-size:25px; line-height:1; }
@media (max-height:360px) { #home li { padding:4px 0; } #home .sheet { padding:11px 18px 12px; } #home h2 { margin-bottom:5px; } }`;
const svg = p => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#6db7ff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

/** o: { link(): Promise of your garden's link's query ('garden=…'), or '' if it could not be saved online } */
export function createHomeCard(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'home'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'full screen on an iPhone');
  el.innerHTML = `<div class="sheet"><button class="x" type="button" aria-label="close">×</button><h2>Full screen, from your Home Screen</h2><ol>
    <li><span>${svg('<path d="M12 15.5V3.5M8 7l4-4 4 4M7.5 10.5H5.5v10h13v-10h-2"/>')}</span><span>Tap <b>Share</b> in the browser’s bar (Safari may keep it under <b>⋯</b>)</span></li>
    <li><span>${svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>')}</span><span>Choose <b>Add to Home Screen</b>, then <b>Add</b></span></li>
    <li><span><img src="assets/icon-180.png" alt=""></span><span>Open the garden from its icon: it fills the screen, with no Safari round it</span></li></ol><p></p></div>`;
  document.body.append(el); const say = el.querySelector('p'); let isOpen = false, was = '';
  async function open() {
    if (isOpen) return; isOpen = true; was = location.pathname + location.search + location.hash; el.classList.add('in'); say.textContent = 'One moment: your garden is being saved, so that the icon opens this same one…';
    let q = ''; try { q = await o.link(); } catch (e) { q = ''; }
    if (!isOpen) return;
    if (q) { try { history.replaceState(null, '', location.pathname + '?' + q + '&nofilm'); } catch (e) { q = ''; } }
    say.textContent = q ? 'It opens this same garden, and keeps the two in step. Your settings and your name start afresh there.' : 'Your garden could not be saved online just now, so the icon would open a fresh one. Close this and try again in a minute to take yours along.';
  }
  function close() { if (!isOpen) return; isOpen = false; el.classList.remove('in'); try { history.replaceState(null, '', was); } catch (e) { /* the address stays as it is */ } }
  el.addEventListener('click', e => { e.stopPropagation(); if (e.target === el || e.target.closest('.x')) close(); });
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'mousedown', 'wheel']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  return { open, close, get isOpen() { return isOpen; } };
}
