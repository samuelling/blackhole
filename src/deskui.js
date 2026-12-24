// deskui.js: what the keyboard, the mouse and the controller can do just now, said on the screen, and no more of it than is any use:
//  - under the dot, what there is to do with what is in front of you, and the button that does it (E; □ or X on a controller);
//  - along the foot, the few buttons that belong to what you are doing. They come up when that changes and go again when you have had time
//    to read them; at a piece of stone work, where there are more of them, they stay. (Settings → Garden → Controls: always, or never.)
//  - G, or L1 held, puts up the gestures;
//  - at the top left, the way to the menu, which has everything else (menu.js).
// It is the same idea as the buttons by the right thumb on a phone (touchui.js), and is fed by the same view of how things are.
import { icon } from './icons.js';

const CSS = `
#dui { position:fixed; inset:0; z-index:6; pointer-events:none; font:12px/1.3 'IBM Plex Mono',ui-monospace,Menlo,monospace; color:#f1ece2; transition:opacity .25s; } #dui.away { opacity:0; }
#dui kbd { font:inherit; font-size:11px; display:inline-flex; align-items:center; justify-content:center; min-width:21px; height:21px; box-sizing:border-box; padding:0 5px; color:#f7f3ea; background:rgba(10,13,18,.72); border:1px solid rgba(241,236,226,.5); border-bottom-width:2px; border-radius:5px; white-space:nowrap; }
#dui.pad kbd { border-radius:11px; border-bottom-width:1px; } #dui kbd svg { display:block; margin:0 -1px; }
#dui .menu { position:absolute; left:18px; top:14px; pointer-events:auto; cursor:pointer; display:flex; align-items:center; gap:7px; font:inherit; font-size:11px; color:rgba(241,236,226,.72); background:none; border:0; padding:4px; text-shadow:0 1px 4px #000; } #dui .menu:hover { color:#fff; }
#dui .offers { position:absolute; left:50%; top:calc(50% + 46px); transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; gap:7px; } #dui .offers:empty { display:none; }
#dui .offer { display:flex; align-items:center; gap:9px; height:32px; padding:0 14px 0 6px; border-radius:17px; background:rgba(34,26,14,.62); border:1px solid rgba(255,214,150,.4); color:#ffeccb; white-space:nowrap; animation:duiIn .18s ease-out; } @keyframes duiIn { from { opacity:0; transform:translateY(5px); } }
#dui .offer.second { background:rgba(11,14,19,.5); border-color:rgba(233,228,218,.2); color:#e9e4da; }
#dui .legend { position:absolute; left:50%; bottom:18px; transform:translateX(-50%); display:flex; flex-wrap:wrap; justify-content:center; gap:7px 17px; width:max-content; max-width:min(1200px, calc(100vw - 40px)); padding:7px 15px; border-radius:19px; background:rgba(8,10,14,.5); opacity:0; transition:opacity .5s; }
#dui .legend.in { opacity:1; transition:opacity .2s; } #dui .legend span, #dui .strip span { display:inline-flex; align-items:center; gap:4px; font-size:11.5px; white-space:nowrap; } #dui .legend span i, #dui .strip span i { font-style:normal; margin-left:3px; color:rgba(241,236,226,.86); }
#dui .strip { position:absolute; left:50%; top:50px; transform:translateX(-50%); display:none; flex-wrap:wrap; justify-content:center; gap:8px 18px; width:max-content; max-width:min(1040px, calc(100vw - 40px)); padding:10px 18px; border-radius:20px; background:rgba(8,10,14,.62); } #dui .strip.in { display:flex; }
/* the rest of the screen, with the row of buttons along its foot gone into the menu */
body.dui #btns { display:none; } body.dui #title { opacity:0; } body.dui.dfps #title { opacity:1; left:120px; } body.dui #hint { color:rgba(241,236,226,.86); text-shadow:0 1px 4px #000, 0 0 2px #000; } body.dui #navHud { bottom:104px; } body.dbusy #armsHud { opacity:0 !important; }
body.tui.dpad #tui { display:none; }
`;
const mouse = k => `<svg viewBox="0 0 16 20" width="13" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.5" y="1.5" width="13" height="17" rx="6.5"/><path d="M8 1.5v6.5M1.5 8h13"/>${k === 'l' ? '<path fill="currentColor" stroke="none" d="M8 2v6H2V8c0-3.5 2.5-6 6-6z"/>' : k === 'r' ? '<path fill="currentColor" stroke="none" d="M8 2v6h6V8c0-3.5-2.500-6-6-6z"/>' : '<rect x="6.6" y="3.4" width="2.8" height="4.6" rx="1.4" fill="currentColor" stroke="none"/>'}</svg>`;
const MOUSE = { click: mouse('l'), right: mouse('r'), wheel: mouse('w') }, SAY = { click: 'left mouse button', right: 'right mouse button', wheel: 'mouse wheel' };

/** The few that matter now. Keys: [keys..., word]; a number is a button of the controller's (gamepad.js), and '6+3' that one with L2 held. */
function keysFor(v) {
  const m = v.mode, h = v.holding, away = ['Q', v.exits.length ? v.exits[0].label : ''];
  if (v.climbing) return [['W', 'S', 'up and down'], ['A', 'D', 'round it'], ['Space', 'let go']];
  if (m === 'space') return [['click', 'drag to turn it'], ['wheel', 'nearer, farther'], away];
  if (m === 'armed') return [['click', 'fire'], ['right', 'aim'], ['R', 'reload'], ['Q', 'put away · hold to leave it here']];
  if (m === 'sextant') return v.raised ? [['click', 'take the sight'], v.stars > 2 && ['R', 'work the fix']] : [['right', 'hold it to your eye'], v.stars > 2 && ['R', 'work the fix'], away];
  if (m === 'plant') return [['click', 'plant'], ['right', 'dig up'], ['R', 'another plant'], away];
  if (m === 'build') return h ? [['click', 'set down'], ['wheel', 'far, near'], ['Q', 'E', 'turn'], ['R', 'tip'], ['V', 'roll'], ['T', 'length in'], ['C', 'on edge'], ['Space', 'bear down'], ['G', 'pass through']] : [['click', 'lift'], ['H', 'hearting'], ['N', 'more stone'], ['⌫', 'undo'], ['Enter', v.finishing ? 'finish: sure?' : 'finish'], away];
  if (m === 'free') return h ? [['click', 'let go'], ['J', 'stick'], ['wheel', 'far, near'], ['Q', 'E', 'turn'], ['R', 'tip'], ['V', 'roll'], ['G', 'pass through']] : [['click', 'lift'], ['N', 'more stone'], ['⌫', 'undo'], ['J', 'glue'], away];
  if (v.exits.length) return [away];
  if (v.stance) return [['Space', 'stand'], v.stance === 1 ? ['C', 'hold to lie down'] : ['C', 'up on one knee']];
  return [['W', 'A', 'S', 'D', 'walk'], ['Shift', 'run'], ['Space', 'jump'], ['right', 'open a void'], ['1', '2', '3', '4', 'gun, sextant, plant, build'], ['G', 'gestures']];
}
function padFor(v) {
  const m = v.mode, h = v.holding;
  if (v.climbing) return [['ls', 'up, down, round it'], [0, 'let go']];
  if (m === 'space') return [['rs', 'turn it'], [6, 7, 'farther, nearer'], [1, 'back inside']];
  if (m === 'armed') return [[7, 'fire'], [6, 'aim'], [2, 'reload'], [3, 'put away · hold to leave it here']];
  if (m === 'sextant') return v.raised ? [[7, 'take the sight'], v.stars > 2 && [2, 'work the fix']] : [[6, 'hold it to your eye'], v.stars > 2 && [2, 'work the fix'], [3, 'put away']];
  if (m === 'plant') return [[7, 'plant'], [2, 'dig up'], [3, 'another plant'], [13, 'done planting']];
  if (m === 'build') return h ? [[7, 'set down'], [12, 13, 'far, near'], [4, 5, 'turn'], [14, 'tip'], [15, 'roll'], [11, 'length in'], ['6+11', 'on edge'], [0, 'bear down'], [10, 'pass through']] : [[7, 'lift'], [2, 'hearting'], [3, 'more stone'], ['6+3', 'undo'], ['6+1', v.finishing ? 'finish: sure?' : 'finish'], [1, 'put away']];
  if (m === 'free') return h ? [[7, 'let go'], [2, 'stick'], [12, 13, 'far, near'], [4, 5, 'turn'], [14, 'tip'], [15, 'roll'], [10, 'pass through']] : [[7, 'lift'], [3, 'more stone'], ['6+3', 'undo'], [2, 'glue'], [1, 'put away']];
  if (v.exits.length) return [[17, v.exits[0].label]];
  if (v.stance) return [[0, 'stand'], v.stance === 1 ? [1, 'hold to lie down'] : [1, 'up on one knee']];
  return [['ls', 'walk'], [0, 'jump'], [6, 'open a void'], [12, 15, 13, 14, 'gun, sextant, plant, build'], [4, 'hold: gestures'], [3, 'Brodie']];
}
const GEST = [['1', 'wave'], ['2', 'bow'], ['3', 'beckon'], ['4', 'this way'], ['5', 'nod'], ['6', 'arms up'], ['7', 'laugh'], ['8', 'dance'], ['9', 'chicken'], ['0', 'stretch']];

/** o: { view(): how things are (main.js, now()), device(): 'keys' | 'pad' | 'touch', pad: gamepad.js's, started(), menu, prompts(): 'auto' | 'on' | 'off' } */
export function createDeskUI(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); if (!o.isTouch) document.body.classList.add('dui');
  const root = document.createElement('div'); root.id = 'dui'; root.className = 'away'; root.innerHTML = '<button class="menu" type="button"></button><div class="offers"></div><div class="strip"></div><div class="legend"></div>'; document.body.appendChild(root);
  const [bMenu, offers, strip, legend] = root.children; bMenu.addEventListener('mousedown', e => e.stopPropagation()); bMenu.addEventListener('click', e => { e.stopPropagation(); bMenu.blur(); o.menu.toggle(); });
  let sig = '', at = 0, gest = false, gestAt = 0, walked = 0;
  const set = (e, h) => { if (e._h !== h) e.innerHTML = e._h = h; };
  function cap(k, pad) {
    if (!pad) return MOUSE[k] ? `<kbd title="${SAY[k]}">${MOUSE[k]}</kbd>` : `<kbd>${k}</kbd>`; const N = o.pad.names(), D = { 12: '↑', 13: '↓', 14: '←', 15: '→', ls: 'left stick', rs: 'right stick' };
    if (typeof k === 'string' && k.includes('+')) { const [a, b] = k.split('+'); return `<kbd>${N[a]}</kbd>+<kbd>${D[b] || N[b]}</kbd>`; } return `<kbd>${D[k] || N[k]}</kbd>`;
  }
  const row = (q, pad) => `<span>${q.slice(0, -1).map(k => cap(k, pad)).join('')}<i>${q[q.length - 1]}</i></span>`;
  function refresh() {
    const dev = o.device(), pad = dev === 'pad', v = o.view(), off = !o.started() || dev === 'touch' || v.film || v.panel || v.pointer || v.down || o.menu.isOpen;
    document.body.classList.toggle('dbusy', v.mode !== 'walk' && v.mode !== 'armed'); document.body.classList.toggle('dfps', !!v.fps); document.body.classList.toggle('dpad', pad);
    root.classList.toggle('away', off); root.classList.toggle('pad', pad); bMenu.style.pointerEvents = off ? 'none' : ''; if (off) { gest = gest && !v.down && !v.film; set(offers, ''); strip.classList.remove('in'); return; }
    set(bMenu, `${cap(pad ? 9 : 'Tab', pad)}menu`);
    // what is in front of you
    const list = [...v.offers].sort((a, b) => (a.id === 'vapor') - (b.id === 'vapor')).slice(0, 2);
    set(offers, list.map((q, i) => `<div class="offer${i ? ' second' : ''}">${q.id === 'vapor' ? cap(pad ? 11 : 'X', pad) : i ? '' : pad ? (v.mode === 'armed' ? 'hold ' : '') + cap(2, true) : cap('E', false)}${q.label}</div>`).join(''));
    // the gestures
    const L1 = pad && o.pad.held(4) && v.mode !== 'space' && !v.work, now = performance.now(); if (gest && (pad || now - gestAt > 9000)) gest = false;
    strip.classList.toggle('in', !!(L1 || gest)); if (L1) set(strip, o.pad.MAP.L1.map(r => row([r[0], r[2]], true)).join('')); else if (gest) set(strip, GEST.map(g => row(g, false)).join(''));
    // what you are doing
    const how = o.prompts(), rows = (pad ? padFor(v) : keysFor(v)).filter(Boolean), plain = v.mode === 'walk' && !v.climbing && !v.stance && !v.exits.length, s = [dev, v.mode, v.climbing, v.stance, v.holding, v.raised, v.stars > 2, v.exits.length].join();
    if (v.arriving) at = now; else if (s !== sig) { sig = s; at = now; if (plain) walked++; }
    const show = how === 'on' || (how !== 'off' && (v.work || (now - at < (plain ? 14000 : 8000) && !(plain && walked > 1))));   // (the plain ones only the first time: after that you know how to walk)
    legend.classList.toggle('in', !!show && !v.arriving && !L1 && !gest); if (show) set(legend, rows.map(r => row(r, pad)).join(''));
  }
  setInterval(refresh, 110);
  return { refresh, get gestures() { return gest; }, set gestures(on) { gest = !!on; gestAt = performance.now(); refresh(); }, remind() { sig = ''; walked = 0; refresh(); }, el: root };
}
